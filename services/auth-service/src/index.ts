import './load-env.js'
import { createApp } from './app.js'

const PORT = Number(process.env.PORT) || 3001
createApp().listen(PORT, () => {
  console.log(`Auth service listening on http://localhost:${PORT}`)
})
