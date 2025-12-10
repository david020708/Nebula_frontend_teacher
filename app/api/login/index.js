const request = require('../../http/request');

/**
 * 用户登录接口
 * POST http://0.0.0.0:8000/nodejs/api/auth/login
 * @param {Object} payload
 * @param {string} payload.username
 * @param {string} payload.password
 * @returns {Promise<{
 *   success: boolean,
 *   message: string,
 *   teacher?: { username: string, name: string, sessionToken: string },
 *   env_content?: string
 * }>}
 */
function login(payload) {
  if (!payload || !payload.username || !payload.password) {
    return Promise.reject({
      message: '用户名与密码为必填项',
      status: 400
    });
  }
  return request.post('/nodejs/api/auth/login', {
    username: payload.username,
    password: payload.password
  });
}

module.exports = {
  login
};


