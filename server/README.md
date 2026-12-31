# Panda photo reader

A small Cloudflare Worker for the iPhone app. It gets one photo, asks an AI running on Cloudflare which plans are in it, and sends them back as a list. Photos are not stored. The daily limits are in `wrangler.jsonc`.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/MissionFoxA/myday_app/tree/iphone-app/server)
