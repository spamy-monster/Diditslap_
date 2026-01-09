# Deployment Guide (Vercel + Aiven)

This guide walks you through deploying the "DiDitSlap" movie platform.

## 1. Database (Aiven MySQL)
1.  **Create Service**: Log in to [Aiven Console](https://console.aiven.io/), create a new **MySQL** service.
2.  **Get Credentials**: Note down the following from the "Overview" tab:
    - Host
    - Port
    - User
    - Password
    - CA Certificate (Download `ca.pem`)
3.  **Prepare CA**:
    - Convert `ca.pem` to a base64 string (to store it as an Env Var).
    - **Mac/Linux**: `base64 -i ca.pem | tr -d '\n'`
    - **Windows (PowerShell)**: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("ca.pem"))`
4.  **Import Schema**: Use a tool like **DBeaver** or **MySQL Workbench** to connect to your Aiven DB and run the SQL scripts in this repo (`didslap-v2-database/*.sql` or run the setup scripts locally pointing to the remote DB).

## 2. Vercel Configuration
1.  **Project Root**: Ensure your project is pushed to GitHub.
2.  **Import Project**: In Vercel dashboard, click "Add New..." -> "Project" -> Import your repo.
3.  **Framework Preset**: Select **Vite**.
4.  **Environment Variables**: Add the following:

| Variable Name     | Value (Example)                  |
| ----------------- | -------------------------------- |
| `DB_HOST`         | `mysql-xxxx-project.aivencloud.com` |
| `DB_USER`         | `avnadmin`                       |
| `DB_PASSWORD`     | `(your_password)`                |
| `DB_NAME`         | `defaultdb` (or your chosen name)|
| `DB_PORT`         | `(your_port)`                    |
| `DB_SSL`          | `true`                           |
| `DB_SSL_CA`       | `(The Base64 string from Step 1)`|
| `VITE_API_URL`    | `/api`                           |
| `RAZORPAY_KEY_ID` | `(your_razorpay_id)`             |
| `RAZORPAY_KEY_SECRET` | `(your_razorpay_secret)`     |

*Note: `VITE_API_URL` should be set to `/api` so that the frontend calls the relative backend path on the same domain.*

5.  **Deploy**: Click **Deploy**.

## 3. Verify
- Visit your Vercel URL.
- Login and check if data loads from Aiven.
- If images or API calls fail, check Vercel "Runtime Logs" (Functions tab).

## Troubleshooting
- **Connection Error**: Check `DB_SSL_CA` base64 string. Ensure no newlines.
- **CORS**: Since Front/Back are on same origin in Vercel (`/api`), CORS should not be an issue, but ensure `app.use(cors())` is present in `server.ts`.
