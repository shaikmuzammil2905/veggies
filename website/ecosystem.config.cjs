module.exports = {
  apps: [
    {
      name: "the-veggies-api",
      script: "npm",
      args: "start",
      cwd: "/var/www/veggies/website",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      error_file: "/var/log/veggies/error.log",
      out_file: "/var/log/veggies/out.log",
      merge_logs: true,
      time: true,
    },
  ],
};
