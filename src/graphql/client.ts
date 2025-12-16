/**
 * GraphQL Client
 * 
 * Client for querying The Graph subgraph with fallback to direct contract calls.
 * Supports both HTTP queries and WebSocket subscriptions.
 */

import { config, isDevelopment } from '../config/environment';
import logger from '../utils/logger';
import {
    GraphLottery,
    GraphTicket,
    GraphClientConfig,
    GraphQueryError,
    GraphConnectionError,
    DEFAULT_GRAPH_CONFIG,
    NormalizedLottery,
    NormalizedTicket,
    NormalizedWinnerData,
} from './types';
import {
    GET_CURRENT_LOTTERY,
    GET_LOTTERIES,
    GET_CLAIMABLE_LOTTERIES,
    GET_USER_TICKETS,
    GET_ALL_USER_TICKETS,
    GET_UNCLAIMED_WINNING_TICKETS,
    GET_WINNERS_DATA,
    DEFAULT_PAGE_SIZE,
} from './queries';
import { storedToDisplay, calculateMatchingDigits, getBracketFromMatches } from '../utils/ticketNumbers';
import { ethers } from '../utils/ethers';

// =========================================
// Client State
// =========================================

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

class GraphQLClient {
    private config: GraphClientConfig;
    private cache: Map<string, CacheEntry<any>> = new Map();
    private wsConnection: WebSocket | null = null;
    private subscriptions: Map<string, (data: any) => void> = new Map();
    private isGraphAvailable: boolean | null = null;

    constructor(clientConfig?: Partial<GraphClientConfig>) {
        this.config = {
            ...DEFAULT_GRAPH_CONFIG,
            ...clientConfig,
            httpEndpoint: clientConfig?.httpEndpoint || this.getDefaultEndpoint(),
        };
    }

    private getDefaultEndpoint(): string {
        // The Graph Network endpoint format
        // Users need to deploy their own subgraph and configure this endpoint
        const graphEndpoint = typeof process !== 'undefined'
            ? process.env?.REACT_APP_GRAPH_ENDPOINT
            : undefined;

        if (graphEndpoint) {
            return graphEndpoint;
        }

        // Return empty - client will use fallback
        logger.warn('No REACT_APP_GRAPH_ENDPOINT configured - using contract fallback');
        return '';
    }

    /**
     * Check if The Graph endpoint is available
     */
    async checkGraphAvailability(): Promise<boolean> {
        if (!this.config.httpEndpoint) {
            this.isGraphAvailable = false;
            return false;
        }

        try {
            const response = await fetch(this.config.httpEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: '{ _meta { block { number } } }',
                }),
            });

            this.isGraphAvailable = response.ok;

            if (this.isGraphAvailable) {
                logger.info('Graph endpoint is available', { endpoint: this.config.httpEndpoint });
            }

            return this.isGraphAvailable;
        } catch (error) {
            logger.warn('Graph endpoint not available, using contract fallback', { error });
            this.isGraphAvailable = false;
            return false;
        }
    }

    /**
     * Execute a GraphQL query
     */
    async query<T>(
        queryString: string,
        variables?: Record<string, any>,
        options?: { skipCache?: boolean; cacheKey?: string }
    ): Promise<T | null> {
        // Check cache first
        const cacheKey = options?.cacheKey || `${queryString}-${JSON.stringify(variables)}`;
        if (!options?.skipCache) {
            const cached = this.getFromCache<T>(cacheKey);
            if (cached) {
                return cached;
            }
        }

        // Check if Graph is available
        if (this.isGraphAvailable === null) {
            await this.checkGraphAvailability();
        }

        if (!this.isGraphAvailable || !this.config.httpEndpoint) {
            logger.debug('Graph not available, returning null for fallback handling');
            return null;
        }

        // Execute query
        let attempts = 0;
        while (attempts < this.config.retryAttempts) {
            try {
                const response = await fetch(this.config.httpEndpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {}),
                    },
                    body: JSON.stringify({
                        query: queryString,
                        variables,
                    }),
                });

                if (!response.ok) {
                    throw new GraphConnectionError(
                        `HTTP ${response.status}: ${response.statusText}`,
                        this.config.httpEndpoint
                    );
                }

                const result = await response.json();

                if (result.errors && result.errors.length > 0) {
                    throw new GraphQueryError(
                        result.errors[0].message,
                        queryString,
                        variables
                    );
                }

                // Cache the result
                this.setCache(cacheKey, result.data);

                return result.data as T;
            } catch (error: any) {
                attempts++;
                if (attempts >= this.config.retryAttempts) {
                    logger.error('GraphQL query failed after retries', {
                        query: queryString.slice(0, 100),
                        attempts,
                        error
                    });
                    return null;
                }
                // Wait before retry
                await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
            }
        }

        return null;
    }

    /**
     * Get cached data
     */
    private getFromCache<T>(key: string): T | null {
        const entry = this.cache.get(key);
        if (!entry) return null;

        const isExpired = Date.now() - entry.timestamp > this.config.cacheTimeout;
        if (isExpired) {
            this.cache.delete(key);
            return null;
        }

        return entry.data as T;
    }

    /**
     * Set cache data
     */
    private setCache<T>(key: string, data: T): void {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
        });
    }

    /**
     * Clear cache
     */
    clearCache(): void {
        this.cache.clear();
    }

    /**
     * Invalidate specific cache entries
     */
    invalidateCache(pattern: string): void {
        for (const key of this.cache.keys()) {
            if (key.includes(pattern)) {
                this.cache.delete(key);
            }
        }
    }

    // =========================================
    // WebSocket Subscriptions
    // =========================================

    /**
     * Connect to WebSocket for subscriptions
     */
    connectWebSocket(): void {
        if (!this.config.wsEndpoint) {
            logger.debug('No WebSocket endpoint configured');
            return;
        }

        if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
            return;
        }

        try {
            this.wsConnection = new WebSocket(this.config.wsEndpoint);

            this.wsConnection.onopen = () => {
                logger.info('WebSocket connected to Graph');

                // Re-subscribe to existing subscriptions
                for (const [id, callback] of this.subscriptions) {
                    // Would need to re-send subscription queries
                    logger.debug('Re-subscribing', { subscriptionId: id });
                }
            };

            this.wsConnection.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.id && this.subscriptions.has(data.id)) {
                        this.subscriptions.get(data.id)?.(data.payload?.data);
                    }
                } catch (error) {
                    logger.error('Failed to parse WebSocket message', error);
                }
            };

            this.wsConnection.onclose = () => {
                logger.info('WebSocket disconnected, will reconnect...');
                setTimeout(() => this.connectWebSocket(), 5000);
            };

            this.wsConnection.onerror = (error) => {
                logger.error('WebSocket error', error);
            };
        } catch (error) {
            logger.error('Failed to create WebSocket connection', error);
        }
    }

    /**
     * Subscribe to updates
     */
    subscribe(
        subscriptionQuery: string,
        variables: Record<string, any>,
        callback: (data: any) => void
    ): string {
        const subscriptionId = `sub_${Date.now()}_${Math.random().toString(36).slice(2)}`;

        this.subscriptions.set(subscriptionId, callback);

        if (this.wsConnection?.readyState === WebSocket.OPEN) {
            this.wsConnection.send(JSON.stringify({
                id: subscriptionId,
                type: 'subscribe',
                payload: {
                    query: subscriptionQuery,
                    variables,
                },
            }));
        }

        return subscriptionId;
    }

    /**
     * Unsubscribe
     */
    unsubscribe(subscriptionId: string): void {
        this.subscriptions.delete(subscriptionId);

        if (this.wsConnection?.readyState === WebSocket.OPEN) {
            this.wsConnection.send(JSON.stringify({
                id: subscriptionId,
                type: 'stop',
            }));
        }
    }

    /**
     * Disconnect WebSocket
     */
    disconnectWebSocket(): void {
        if (this.wsConnection) {
            this.wsConnection.close();
            this.wsConnection = null;
        }
        this.subscriptions.clear();
    }

    // =========================================
    // High-Level Query Methods
    // =========================================

    /**
     * Get current lottery data
     */
    async getCurrentLottery(lotteryId: number): Promise<NormalizedLottery | null> {
        const result = await this.query<{ lottery: GraphLottery | null }>(
            GET_CURRENT_LOTTERY,
            { id: lotteryId.toString() }
        );

        if (!result?.lottery) return null;

        return this.normalizeLottery(result.lottery);
    }

    /**
     * Get claimable lotteries
     */
    async getClaimableLotteries(limit: number = 50): Promise<NormalizedLottery[]> {
        const result = await this.query<{ lotteries: GraphLottery[] }>(
            GET_CLAIMABLE_LOTTERIES,
            { first: limit }
        );

        if (!result?.lotteries) return [];

        return result.lotteries.map(l => this.normalizeLottery(l));
    }

    /**
     * Get winners data for display
     */
    async getWinnersData(limit: number = 10): Promise<NormalizedWinnerData[]> {
        const result = await this.query<{ lotteries: GraphLottery[] }>(
            GET_WINNERS_DATA,
            { first: limit }
        );

        if (!result?.lotteries) return [];

        return result.lotteries.map(lottery => this.normalizeWinnerData(lottery));
    }

    /**
     * Get user's unclaimed winning tickets
     */
    async getUnclaimedWinningTickets(
        userAddress: string,
        limit: number = 100
    ): Promise<NormalizedTicket[]> {
        const result = await this.query<{ tickets: Array<GraphTicket & { lottery: GraphLottery }> }>(
            GET_UNCLAIMED_WINNING_TICKETS,
            { userId: userAddress.toLowerCase(), first: limit }
        );

        if (!result?.tickets) return [];

        // Filter to only winning tickets
        return result.tickets
            .map(ticket => this.normalizeTicket(ticket, ticket.lottery))
            .filter(ticket => {
                if (!ticket) return false;
                const lottery = result.tickets.find(t => t.id === ticket.id.toString())?.lottery;
                if (!lottery?.finalNumber) return false;

                const matches = calculateMatchingDigits(ticket.number, parseInt(lottery.finalNumber));
                return matches >= 1;
            })
            .filter((t): t is NormalizedTicket => t !== null);
    }

    /**
     * Get user tickets for a specific lottery
     */
    async getUserTickets(
        userAddress: string,
        lotteryId: number,
        limit: number = 1000
    ): Promise<NormalizedTicket[]> {
        const result = await this.query<{ tickets: Array<GraphTicket & { lottery: GraphLottery }> }>(
            GET_USER_TICKETS,
            {
                userId: userAddress.toLowerCase(),
                lotteryId: lotteryId.toString(),
                first: limit,
                skip: 0
            }
        );
        if (!result?.tickets) return [];
        return result.tickets
            .map(ticket => this.normalizeTicket(ticket, ticket.lottery))
            .filter((t): t is NormalizedTicket => t !== null);
    }

    // =========================================
    // Normalization Helpers
    // =========================================

    private normalizeLottery(lottery: GraphLottery): NormalizedLottery {
        const finalNum = lottery.finalNumber ? parseInt(lottery.finalNumber) : null;

        return {
            id: parseInt(lottery.id),
            status: lottery.status,
            startTime: new Date(parseInt(lottery.startTime) * 1000),
            endTime: new Date(parseInt(lottery.endTime) * 1000),
            ticketPrice: parseFloat(ethers.formatUnits(lottery.priceTicketInUsdt, 18)),
            discountDivisor: parseInt(lottery.discountDivisor),
            rewardsBreakdown: lottery.rewardsBreakdown.map(r => parseInt(r)),
            treasuryFee: parseInt(lottery.treasuryFee),
            prizePool: parseFloat(ethers.formatUnits(lottery.amountCollectedInUsdt, 18)),
            finalNumber: finalNum && finalNum >= 1000000 && finalNum <= 1999999 ? finalNum : null,
            firstTicketId: parseInt(lottery.firstTicketId),
            lastTicketId: parseInt(lottery.firstTicketIdNextLottery),
            winnersPerBracket: lottery.countWinnersPerBracket.map(c => parseInt(c)),
            prizePerBracket: lottery.usdtPerBracket.map(u => parseFloat(ethers.formatUnits(u, 18))),
        };
    }

    private normalizeTicket(
        ticket: GraphTicket,
        lottery?: GraphLottery
    ): NormalizedTicket | null {
        const storedNumber = parseInt(ticket.number);
        const displayNumbers = storedToDisplay(storedNumber);

        if (!displayNumbers) return null;

        return {
            id: parseInt(ticket.id),
            lotteryId: parseInt(ticket.lottery.id),
            ownerAddress: ticket.owner.id,
            number: storedNumber,
            displayNumbers,
            claimed: ticket.claimed,
        };
    }

    private normalizeWinnerData(lottery: GraphLottery): NormalizedWinnerData {
        const finalNum = parseInt(lottery.finalNumber || '0');
        const winningNumbers = storedToDisplay(finalNum) || [0, 0, 0, 0, 0, 0];
        const prizePool = parseFloat(ethers.formatUnits(lottery.amountCollectedInUsdt, 18));

        const brackets = [];
        for (let i = 5; i >= 0; i--) {
            const winners = parseInt(lottery.countWinnersPerBracket[i] || '0');
            const prizePerWinner = parseFloat(ethers.formatUnits(lottery.usdtPerBracket[i] || '0', 18));

            brackets.push({
                tier: i + 1, // 1-6 matches
                winners,
                prizePerWinner,
                totalPrize: prizePerWinner * winners,
            });
        }

        const firstTicketId = parseInt(lottery.firstTicketId || '0');
        const lastTicketId = parseInt(lottery.firstTicketIdNextLottery || '0');
        const totalTickets = lastTicketId > firstTicketId ? lastTicketId - firstTicketId : 0;

        return {
            drawId: parseInt(lottery.id),
            date: new Date(parseInt(lottery.endTime) * 1000),
            winningNumbers,
            prizePool,
            brackets,
            totalTickets,
            isLatest: false, // Will be set by caller
        };
    }

    // =========================================
    // Status
    // =========================================

    isAvailable(): boolean {
        return this.isGraphAvailable === true;
    }

    getConfig(): GraphClientConfig {
        return { ...this.config };
    }
}

// =========================================
// Singleton Instance
// =========================================

let clientInstance: GraphQLClient | null = null;

export const getGraphClient = (): GraphQLClient => {
    if (!clientInstance) {
        clientInstance = new GraphQLClient();
    }
    return clientInstance;
};

export const initGraphClient = async (): Promise<boolean> => {
    const client = getGraphClient();
    return await client.checkGraphAvailability();
};

export default GraphQLClient;
