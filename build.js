#!/usr/bin/env node
const fs = require('fs-extra')
const path = require('path')
const serve = require('serve-http')
const esbuild = require('esbuild')

const buildDir = 'build'
const publicDir = 'public'
const imageDir = 'danoniplus-images'

const args = process.argv.slice(2)
const watchMode = args.includes('-watch') || args.includes('--watch') || args.includes('-w')
const debug = args.includes('-g') || args.includes('-debug')
const inlineSourcemap = args.includes('-inline-sourcemap')

const buildOptions = {
  entryPoints: ['src/index.jsx'],
  outfile: `${buildDir}/index.js`,
  bundle: true,
  jsxFactory: 'h',
  define: { DEBUG: debug ? 'true' : 'false' },
  minify: !debug,
  sourcemap: inlineSourcemap ? 'inline' : false,
  logLevel: watchMode ? 'info' : 'warning'
}

function copyAssets() {
  fs.copySync(publicDir, buildDir)
  fs.readdirSync(imageDir).forEach(image => {
    if (image !== 'LICENSE') {
      fs.copyFileSync(path.join(imageDir, image), path.join(buildDir, image))
    }
  })
}

function watchAssets() {
  for (const dir of [publicDir, imageDir]) {
    fs.watch(dir, (eventType, filename) => {
      if (!filename) return
      const src = path.join(dir, filename)
      if (src === path.join(imageDir, 'LICENSE')) return

      const dest = path.join(buildDir, path.basename(src))
      fs.copyFileSync(src, dest)
      console.log(`Copied ${src} -> ${dest}`)
    })
  }
}

async function main() {
  if (watchMode) {
    const context = await esbuild.context(buildOptions)
    await context.watch()
    copyAssets()
    watchAssets()

    serve.createServer({
      port: 54321,
      pubdir: path.join(__dirname, buildDir)
    })
    console.log('Watching files for changes...')
  } else {
    await esbuild.build(buildOptions)
    copyAssets()
    console.log(`Wrote ${buildDir}/index.js`)
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
