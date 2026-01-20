# Guía de Publicación y Whitelisting (Evitar Advertencias de "Scam")

Las billeteras como MetaMask y Trust Wallet muestran advertencias de seguridad en dominios nuevos o contratos no verificados para proteger a los usuarios. Para eliminar estas advertencias y mostrar tu dApp como legítima, debes seguir estos pasos.

## Paso 1: Verificación del Contrato en BscScan (Crítico)

Este es el paso más importante. Un contrato sin verificar es una bandera roja inmediata.

1.  **Ve a BscScan:** Busca la dirección de tu contrato `NexusLottery` en [BscScan.com](https://bscscan.com/).
2.  **Pestaña Contract:** Haz clic en la pestaña "Contract".
3.  **Verify and Publish:** Haz clic en el enlace "Verify and Publish".
4.  **Configuración:**
    *   **Compiler Type:** Solidity (Single file) o Standard-Json-Input (si usas Hardhat/Truffle plugin es más fácil).
    *   **Compiler Version:** Debe coincidir EXACTAMENTE con la usada en el despliegue (revisa `hardhat.config.js`).
    *   **License:** Selecciona la licencia (ej. MIT).
5.  **Código:** Pega tu código fuente aplanado (Flattened) o sube los archivos JSON generados.
6.  **Verificar:** Si todo coincide, aparecerá un check verde ✅ en el contrato.

## Paso 2: Actualizar Información del Token/Proyecto en BscScan

1.  Regístrate en BscScan y entra a tu cuenta.
2.  Ve a la página de tu contrato.
3.  Haz clic en **"Update Token Info"** (o "Update Contract Info" en el menú "More").
4.  **Formulario:**
    *   Sube el **Logo** oficial de Nexus Lottery.
    *   Enlace al **Sitio Web Oficial**.
    *   Enlaces a **Redes Sociales** (Twitter/X, Telegram).
    *   **Whitepaper:** Enlace a tu documentación.
5.  *Nota: BscScan revisará esta solicitud. Tener esto aprobado da mucha credibilidad.*

## Paso 3: Reportar Falso Positivo a MetaMask (Phishing Detection)

Si MetaMask muestra una pantalla roja de advertencia al entrar a tu web:

1.  **GitHub de MetaMask:** MetaMask usa una lista comunitaria de dominios seguros/inseguros.
2.  **Formulario de Reporte:** Ve a [MetaMask/eth-phishing-detect](https://github.com/MetaMask/eth-phishing-detect/issues).
3.  Abre un **New Issue** seleccionando "Report a false positive" (o similar) o usa su [Formulario de Soporte Oficial](https://support.metamask.io/).
4.  **Provee evidencia:**
    *   Enlace a tu contrato verificado en BscScan.
    *   Explicación de qué hace tu dApp (Lotería descentralizada).
    *   Enlace a tu código fuente público (GitHub) si es posible.

## Paso 4: Blockaid y Otras Listas de Seguridad

Las billeteras modernas usan servicios de escaneo en tiempo real.

1.  **Blockaid:** Muchos wallets usan Blockaid. Si tu dApp es marcada, puedes contactar a su soporte para revisión.
2.  **Chainalysis / Otros:** Generalmente se basan en reportes de usuarios.

## Paso 5: Buenas Prácticas en tu Web

Para que los algoritmos automáticos no te marquen:

1.  **Certificado SSL:** Asegúrate de que tu sitio usa `https://` con un certificado válido (Vercel lo hace automático).
2.  **Avisos Legales:** Incluye un Footer con "Terms of Service" y "Privacy Policy". Aunque sea DeFi, da legitimidad.
3.  **Evitar Keywords Agresivas:** Evita textos ocultos o promesas de ganancias irreales ("Guaranteed 1000x") en el HTML, ya que los crawlers lo detectan.

---

### Resumen de Prioridades
1.  ✅ **Verificar Contrato en BscScan** (Haz esto HOY).
2.  ✅ **Actualizar Info Social en BscScan** (Haz esto en cuanto verifiques).
3.  ✅ **Reportar a MetaMask** (Solo si ya te sale la pantalla roja).
