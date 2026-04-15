
# MERN Stack AI Chatbot

This is an AI Chatbot application, inspired by ChatGPT, by using MERN Stack and OpenAI

It's a customized chatbot where each message of the user is stored in DB and can be retrieved and deleted.

It's a completely secure application using JWT Tokens, HTTP-Only Cookies, Signed Cookies, Password Encryption, and Middleware Chains.

Contributions are welcome

## Database

The backend now uses MySQL instead of MongoDB.

Required environment variables:

- `MYSQL_HOST`
- `MYSQL_PORT` default: `3306`
- `MYSQL_USER`
- `MYSQL_PASSWORD`
- `MYSQL_DATABASE`
- `JWT_SECRET`
- `COOKIE_SECRET`
- `OPENAI_API_SECRET`

Optional environment variables:

- `CLIENT_URL` default: `http://localhost:5173`
- `PORT` default: `5000`

On startup, the server automatically creates the configured database (if it does not exist), then creates these tables:

- `users`
- `chats`
