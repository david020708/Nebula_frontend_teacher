;(function (root, factory) {
  var api = factory(root.axios);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.request = api;
})(typeof self !== 'undefined' ? self : this, function (axios) {
  if (!axios) {
    throw new Error('axios 未加载。请确保在页面中先引入 axios。');
  }

  // Default remote API host. Allow override in packaged renderer via localStorage key "apiBaseUrl"
  // Use localhost for client access; 0.0.0.0 is not routable from the renderer
  var DEFAULT_BASE_URL = 'https://jcososnvyogo.sealosbja.site';
  var BASE_URL = (function () {
    try {
      if (typeof localStorage !== 'undefined') {
        var stored = localStorage.getItem('apiBaseUrl');
        if (stored) {
          // Trim and return non-empty overrides
          var trimmed = stored.trim();
          if (trimmed) return trimmed;
        }
      }
    } catch (e) {
      // ignore and fall back to default
    }
    return DEFAULT_BASE_URL;
  })();
  var DEFAULT_TIMEOUT_MS = 15000;

  function getAuthToken() {
    try {
      if (typeof localStorage !== 'undefined') {
        // 优先使用通用 token 键名
        var token = localStorage.getItem('authToken');
        if (token) return token;
        // 兼容可能的 session 结构
        var session = localStorage.getItem('nebulaSession');
        if (session) {
          var parsed = JSON.parse(session);
          if (parsed && parsed.token) return parsed.token;
        }
      }
    } catch (_) {}
    return null;
  }

  var instance = axios.create({
    baseURL: BASE_URL,
    timeout: DEFAULT_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json'
    },
    withCredentials: false
  });

  instance.interceptors.request.use(
    function (config) {
      var token = getAuthToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = 'Bearer ' + token;
      }
      return config;
    },
    function (error) {
      return Promise.reject(error);
    }
  );

  instance.interceptors.response.use(
    function (response) {
      // 统一返回 data 字段，若没有则返回原响应
      return typeof response.data !== 'undefined' ? response.data : response;
    },
    function (error) {
      // 规范化错误对象
      var norm = {
        message: (error && (error.message || (error.response && error.response.statusText))) || '网络错误',
        status: error && error.response ? error.response.status : null,
        data: error && error.response ? error.response.data : null,
        config: error ? error.config : null
      };
      return Promise.reject(norm);
    }
  );

  function buildUrl(url, params) {
    if (!params) return url;
    var usp = new URLSearchParams();
    Object.keys(params).forEach(function (key) {
      var val = params[key];
      if (val === undefined || val === null) return;
      if (Array.isArray(val)) {
        val.forEach(function (v) {
          usp.append(key, v);
        });
      } else {
        usp.append(key, val);
      }
    });
    var qs = usp.toString();
    return qs ? url + (url.indexOf('?') === -1 ? '?' : '&') + qs : url;
  }

  var api = {
    instance: instance,
    get: function (url, params, config) {
      return instance.get(buildUrl(url, params), config);
    },
    delete: function (url, params, config) {
      return instance.delete(buildUrl(url, params), config);
    },
    post: function (url, data, config) {
      return instance.post(url, data, config);
    },
    put: function (url, data, config) {
      return instance.put(url, data, config);
    },
    patch: function (url, data, config) {
      return instance.patch(url, data, config);
    }
  };

  return api;
});


