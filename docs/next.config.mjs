import { networkInterfaces } from 'node:os'
import { resolve } from 'node:path'

/** @type {import('next').NextConfig} */
const config = {
  turbopack: { root: resolve(import.meta.dirname, '..') },
  devIndicators: false,
  allowedDevOrigins: Object.values(networkInterfaces())
    .flat()
    .filter((entry) => entry?.family === 'IPv4' && !entry.internal)
    .map((entry) => entry.address),
}

export default config
