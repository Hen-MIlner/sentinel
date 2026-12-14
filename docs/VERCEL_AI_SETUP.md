# SENTINEL: configure the DeepSeek API key

The AI route reads `process.env.DEEPSEEK_API_KEY` on the server. The key is not needed in browser code.

## Add it in Vercel

1. Open the [Sentinel environment variables](https://vercel.com/hen-milners-projects/sentinel/settings/environment-variables) page.
2. Create a variable named `DEEPSEEK_API_KEY`.
3. Paste the key into the Value field in Vercel itself. Do not paste it into ChatGPT, GitHub, source files or screenshots.
4. Set the type to **Sensitive**.
5. Select **Production**, **Preview** and **Development**.
6. Save the variable and redeploy the latest production deployment.

The Settings page in SENTINEL checks whether the server can see the variable. It never displays the key itself.

## Local development

Copy `.env.example` to `.env.local` and add the key there. Keep `.env.local` out of Git.
