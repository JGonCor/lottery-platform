/**
 * Script de Ayuda para Despliegue en Vercel
 * Nexus Lottery
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(`  ${title}`, 'bright');
  console.log('='.repeat(60) + '\n');
}

function execCommand(command, silent = false) {
  try {
    const output = execSync(command, { 
      encoding: 'utf-8',
      stdio: silent ? 'pipe' : 'inherit'
    });
    return { success: true, output };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function checkPrerequisites() {
  logSection('🔍 Verificando Requisitos Previos');

  // Verificar Node.js
  log('✓ Verificando Node.js...', 'cyan');
  const nodeVersion = process.version;
  log(`  Node.js: ${nodeVersion}`, 'green');

  // Verificar npm
  log('✓ Verificando npm...', 'cyan');
  const result = execCommand('npm --version', true);
  if (result.success) {
    log(`  npm: v${result.output.trim()}`, 'green');
  } else {
    log('  ✗ npm no encontrado', 'red');
    return false;
  }

  // Verificar Vercel CLI
  log('✓ Verificando Vercel CLI...', 'cyan');
  const vercelCheck = execCommand('vercel --version', true);
  if (vercelCheck.success) {
    log(`  Vercel CLI: ${vercelCheck.output.trim()}`, 'green');
  } else {
    log('  ✗ Vercel CLI no está instalado', 'yellow');
    log('  Instalando Vercel CLI...', 'cyan');
    const installResult = execCommand('npm install -g vercel', false);
    if (!installResult.success) {
      log('  ✗ Error instalando Vercel CLI', 'red');
      log('  Por favor, ejecuta manualmente: npm install -g vercel', 'yellow');
      return false;
    }
    log('  ✓ Vercel CLI instalado correctamente', 'green');
  }

  // Verificar Git
  log('✓ Verificando Git...', 'cyan');
  const gitCheck = execCommand('git --version', true);
  if (gitCheck.success) {
    log(`  ${gitCheck.output.trim()}`, 'green');
  } else {
    log('  ✗ Git no encontrado (opcional)', 'yellow');
  }

  // Verificar archivo vercel.json
  log('✓ Verificando configuración...', 'cyan');
  const vercelJsonPath = path.join(process.cwd(), 'vercel.json');
  if (fs.existsSync(vercelJsonPath)) {
    log('  ✓ vercel.json encontrado', 'green');
    const vercelConfig = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf-8'));
    const domain = vercelConfig.env?.REACT_APP_DOMAIN;
    if (domain) {
      log(`  ✓ Dominio configurado: ${domain}`, 'green');
    }
  } else {
    log('  ✗ vercel.json no encontrado', 'red');
    return false;
  }

  // Verificar package.json
  const packageJsonPath = path.join(process.cwd(), 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    log('  ✓ package.json encontrado', 'green');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
    if (packageJson.scripts?.build) {
      log('  ✓ Script de build configurado', 'green');
    } else {
      log('  ✗ Script de build no encontrado', 'red');
      return false;
    }
  }

  return true;
}

function testBuild() {
  logSection('🔨 Probando Build Local');

  log('Ejecutando: npm run build', 'cyan');
  log('Esto puede tomar 1-2 minutos...', 'yellow');
  
  const result = execCommand('npm run build', false);
  
  if (result.success) {
    log('\n✓ Build exitoso', 'green');
    
    // Verificar que la carpeta build existe
    const buildPath = path.join(process.cwd(), 'build');
    if (fs.existsSync(buildPath)) {
      const files = fs.readdirSync(buildPath);
      log(`✓ Carpeta build creada con ${files.length} archivos/carpetas`, 'green');
      return true;
    } else {
      log('✗ Carpeta build no encontrada', 'red');
      return false;
    }
  } else {
    log('\n✗ Build falló', 'red');
    log('Por favor, revisa los errores arriba y corrígelos antes de desplegar.', 'yellow');
    return false;
  }
}

function deployToVercel(isProduction = false) {
  logSection(isProduction ? '🚀 Desplegando a PRODUCCIÓN' : '🔄 Desplegando Preview');

  // Verificar si está logueado
  log('Verificando autenticación...', 'cyan');
  const whoamiResult = execCommand('vercel whoami', true);
  
  if (!whoamiResult.success) {
    log('No estás autenticado en Vercel.', 'yellow');
    log('Ejecutando: vercel login', 'cyan');
    
    const loginResult = execCommand('vercel login', false);
    if (!loginResult.success) {
      log('✗ Error al iniciar sesión', 'red');
      return false;
    }
  } else {
    log(`✓ Autenticado como: ${whoamiResult.output.trim()}`, 'green');
  }

  // Desplegar
  log('\nIniciando despliegue...', 'cyan');
  const deployCommand = isProduction ? 'vercel --prod' : 'vercel';
  
  log(`Ejecutando: ${deployCommand}`, 'cyan');
  log('Esto puede tomar 2-5 minutos...', 'yellow');
  
  const deployResult = execCommand(deployCommand, false);
  
  if (deployResult.success) {
    log('\n✓ Despliegue exitoso', 'green');
    return true;
  } else {
    log('\n✗ Despliegue falló', 'red');
    return false;
  }
}

function showNextSteps() {
  logSection('📝 Próximos Pasos');

  log('Tu aplicación ha sido desplegada. Ahora necesitas:', 'bright');
  console.log('');
  log('1. 🌐 Configurar el Dominio Personalizado:', 'cyan');
  log('   - Ve a: https://vercel.com/[tu-usuario]/nexus-lottery', 'yellow');
  log('   - Settings → Domains → Add Domain', 'yellow');
  log('   - Ingresa: nexuslottery.site', 'yellow');
  log('   - Configura los DNS según las instrucciones', 'yellow');
  console.log('');
  
  log('2. 🔒 Verificar SSL:', 'cyan');
  log('   - Vercel lo configurará automáticamente en 10-15 minutos', 'yellow');
  console.log('');
  
  log('3. ✅ Probar el Sitio:', 'cyan');
  log('   - Espera a que el DNS propague (1-24 horas)', 'yellow');
  log('   - Abre: https://nexuslottery.site', 'yellow');
  log('   - Prueba todas las funcionalidades', 'yellow');
  console.log('');
  
  log('4. 📊 Activar Analytics:', 'cyan');
  log('   - Ve al dashboard de tu proyecto', 'yellow');
  log('   - Analytics → Enable Analytics', 'yellow');
  log('   - Speed Insights → Enable', 'yellow');
  console.log('');
  
  log('Para más detalles, consulta: DESPLIEGUE-VERCEL.md', 'bright');
}

function showMenu() {
  console.clear();
  logSection('🚀 Nexus Lottery - Despliegue en Vercel');

  console.log('Selecciona una opción:\n');
  console.log('  1. Verificar requisitos previos');
  console.log('  2. Probar build local');
  console.log('  3. Desplegar preview (testing)');
  console.log('  4. Desplegar a PRODUCCIÓN');
  console.log('  5. Proceso completo (todo en uno)');
  console.log('  6. Salir\n');
}

function promptUser(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  showMenu();
  
  const choice = await promptUser('Ingresa tu opción (1-6): ');
  
  switch (choice) {
    case '1':
      if (checkPrerequisites()) {
        log('\n✓ Todos los requisitos están cumplidos', 'green');
      } else {
        log('\n✗ Algunos requisitos no están cumplidos', 'red');
      }
      break;
      
    case '2':
      if (testBuild()) {
        log('\n✓ Build local exitoso. Estás listo para desplegar.', 'green');
      }
      break;
      
    case '3':
      if (deployToVercel(false)) {
        showNextSteps();
      }
      break;
      
    case '4':
      log('\n⚠️  ADVERTENCIA: Vas a desplegar a PRODUCCIÓN', 'yellow');
      const confirm = await promptUser('¿Estás seguro? (escribe "SI" para confirmar): ');
      
      if (confirm.toUpperCase() === 'SI') {
        if (deployToVercel(true)) {
          showNextSteps();
        }
      } else {
        log('Despliegue cancelado', 'yellow');
      }
      break;
      
    case '5':
      log('\n🚀 Iniciando proceso completo de despliegue...', 'bright');
      
      // Paso 1: Verificar requisitos
      if (!checkPrerequisites()) {
        log('\n✗ No se puede continuar. Corrige los errores y vuelve a intentar.', 'red');
        break;
      }
      
      // Paso 2: Probar build
      if (!testBuild()) {
        log('\n✗ No se puede continuar. El build falló.', 'red');
        break;
      }
      
      // Paso 3: Confirmar despliegue
      log('\n⚠️  ¿Desplegar a producción o preview?', 'yellow');
      const deployType = await promptUser('Escribe "produccion" o "preview": ');
      
      const isProd = deployType.toLowerCase().includes('prod');
      
      if (isProd) {
        const finalConfirm = await promptUser('\n⚠️  ÚLTIMA CONFIRMACIÓN: ¿Desplegar a PRODUCCIÓN? (SI/NO): ');
        if (finalConfirm.toUpperCase() !== 'SI') {
          log('Despliegue cancelado', 'yellow');
          break;
        }
      }
      
      // Paso 4: Desplegar
      if (deployToVercel(isProd)) {
        showNextSteps();
      }
      break;
      
    case '6':
      log('\n👋 ¡Hasta luego!', 'cyan');
      process.exit(0);
      break;
      
    default:
      log('\n✗ Opción inválida', 'red');
      break;
  }
  
  // Preguntar si quiere hacer algo más
  console.log('');
  const again = await promptUser('¿Quieres hacer algo más? (s/n): ');
  if (again.toLowerCase() === 's') {
    main();
  } else {
    log('\n👋 ¡Hasta luego!', 'cyan');
  }
}

// Ejecutar
main().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});