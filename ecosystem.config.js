module.exports = {
  apps: [
    {
      name:         'network-api',
      script:       'server.js',
      instances:    1,
      exec_mode:    'fork',
      watch:        false,
      autorestart:  true,
      max_restarts: 10,
      restart_delay: 3000,
      env: {
        NODE_ENV: 'production',
        PORT:     4000,
      },
      out_file:        '/var/log/network-api/out.log',
      error_file:      '/var/log/network-api/error.log',
      merge_logs:      true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
  ],
};
