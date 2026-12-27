// Settings come from environment variables. The defaults suit a laptop.
// Containers set HOST=0.0.0.0 so the server accepts connections from outside the container.
export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? '127.0.0.1',
};
