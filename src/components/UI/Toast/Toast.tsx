import React from 'react';
import toast, { Toaster, ToastOptions } from 'react-hot-toast';
import styled from 'styled-components';

const ToastContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.cardBackground};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  box-shadow: ${({ theme }) => theme.shadows.lg};
  min-width: 300px;
  max-width: 500px;
  backdrop-filter: blur(10px);
`;

const Icon = styled.div<{ type: 'success' | 'error' | 'info' | 'loading' }>`
  font-size: 24px;
  flex-shrink: 0;
  animation: ${({ type }) => type === 'loading' ? 'spin 1s linear infinite' : 'none'};
  
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

const Content = styled.div`
  flex: 1;
`;

const Title = styled.div`
  font-weight: 600;
  font-size: 14px;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 4px;
`;

const Message = styled.div`
  font-size: 13px;
  color: ${({ theme }) => theme.colors.textSubtle};
  line-height: 1.4;
`;

const ActionLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  margin-top: 8px;
  transition: opacity 0.2s;
  
  &:hover {
    opacity: 0.8;
    text-decoration: underline;
  }
`;

interface CustomToastProps {
  title: string;
  message?: string;
  type: 'success' | 'error' | 'info' | 'loading';
  txHash?: string;
}

const CustomToast: React.FC<CustomToastProps> = ({ title, message, type, txHash }) => {
  const getIcon = () => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'loading': return '⏳';
      default: return 'ℹ️';
    }
  };

  const networkType = process.env.REACT_APP_NETWORK === 'testnet' ? 'testnet.' : '';
  const scanUrl = `https://${networkType}bscscan.com/tx/${txHash}`;

  return (
    <ToastContainer>
      <Icon type={type}>{getIcon()}</Icon>
      <Content>
        <Title>{title}</Title>
        {message && <Message>{message}</Message>}
        {txHash && (
          <ActionLink
            href={scanUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on BscScan →
          </ActionLink>
        )}
      </Content>
    </ToastContainer>
  );
};

const defaultOptions: ToastOptions = {
  duration: 4000,
  position: 'top-right',
  style: {
    background: 'transparent',
    boxShadow: 'none',
    padding: 0,
  },
};

export const showToast = {
  success: (title: string, message?: string) => {
    toast.custom(
      (t) => <CustomToast title={title} message={message} type="success" />,
      { ...defaultOptions, duration: 3000 }
    );
  },

  error: (title: string, message?: string) => {
    toast.custom(
      (t) => <CustomToast title={title} message={message} type="error" />,
      { ...defaultOptions, duration: 5000 }
    );
  },

  info: (title: string, message?: string) => {
    toast.custom(
      (t) => <CustomToast title={title} message={message} type="info" />,
      defaultOptions
    );
  },

  loading: (title: string, message?: string) => {
    return toast.custom(
      (t) => <CustomToast title={title} message={message} type="loading" />,
      { ...defaultOptions, duration: Infinity }
    );
  },

  transaction: (txHash: string, title: string = 'Transacción enviada') => {
    toast.custom(
      (t) => <CustomToast title={title} type="info" txHash={txHash} />,
      { ...defaultOptions, duration: 10000 }
    );
  },

  promise: <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string;
      error: string;
    }
  ) => {
    const loadingToast = showToast.loading(messages.loading);
    
    promise
      .then(() => {
        toast.dismiss(loadingToast);
        showToast.success(messages.success);
      })
      .catch((error) => {
        toast.dismiss(loadingToast);
        showToast.error(messages.error, error?.message || 'Por favor intenta nuevamente');
      });
    
    return promise;
  },
};

export const ToastProvider: React.FC = () => {
  return (
    <Toaster
      toastOptions={{
        style: {
          background: 'transparent',
          boxShadow: 'none',
        },
      }}
    />
  );
};

export default ToastProvider;

