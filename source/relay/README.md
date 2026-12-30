# Kaleb's World relay
Online games go through this small Cloudflare Worker, so players never learn each other's internet address. Packets are sealed with the game code; the relay can't read them and stores nothing. It fits the free plan.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/6wsfwhshty-debug/kalebs-world/tree/main/source/relay)

After it is deployed, put its address (`wss://….workers.dev`) in `RELAY` at the top of `source/bundle/meet.js` and release a new version.
