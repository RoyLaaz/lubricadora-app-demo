const axios = require('axios');

// Verificar reCAPTCHA v2 o v3
const verificarCaptcha = async (captchaToken, version = 'v2') => {
  try {
    const secretKey = version === 'v3' 
      ? process.env.RECAPTCHA_V3_SECRET_KEY 
      : process.env.RECAPTCHA_V2_SECRET_KEY;

    if (!secretKey) {
      console.warn('⚠️ Clave secreta de reCAPTCHA no configurada');
      // En desarrollo, permitir sin verificación
      if (process.env.NODE_ENV === 'development') {
        return { success: true, desarrollo: true };
      }
      return { success: false, error: 'Configuración de CAPTCHA no disponible' };
    }

    const response = await axios.post(
      'https://www.google.com/recaptcha/api/siteverify',
      null,
      {
        params: {
          secret: secretKey,
          response: captchaToken
        }
      }
    );

    if (!response.data.success) {
      return {
        success: false,
        error: 'Verificación de CAPTCHA falló',
        errores: response.data['error-codes']
      };
    }

    // Para reCAPTCHA v3, verificar score
    if (version === 'v3') {
      const score = response.data.score;
      if (score < 0.5) {
        return {
          success: false,
          error: 'Score de CAPTCHA muy bajo',
          score
        };
      }
      return {
        success: true,
        score,
        action: response.data.action
      };
    }

    return { success: true };

  } catch (error) {
    console.error('❌ Error al verificar CAPTCHA:', error.message);
    return {
      success: false,
      error: 'Error al conectar con servicio de CAPTCHA'
    };
  }
};

// Middleware para verificar CAPTCHA en rutas específicas
const middlewareCaptcha = (version = 'v2') => {
  return async (req, res, next) => {
    const captchaToken = req.body.captchaToken || req.body.recaptchaToken;

    if (!captchaToken) {
      return res.status(400).json({
        error: 'Token de CAPTCHA requerido',
        mensaje: 'Por favor complete la verificación de CAPTCHA'
      });
    }

    const resultado = await verificarCaptcha(captchaToken, version);

    if (!resultado.success) {
      return res.status(400).json({
        error: 'Verificación de CAPTCHA falló',
        mensaje: resultado.error || 'No se pudo verificar que eres humano',
        detalles: resultado.errores
      });
    }

    req.captchaVerificado = true;
    if (resultado.score) {
      req.captchaScore = resultado.score;
    }
    
    next();
  };
};

module.exports = {
  verificarCaptcha,
  middlewareCaptcha
};