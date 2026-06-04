import './load-env.js'
import { createApp } from './app.js'

const PORT = Number(process.env.PORT) || 3002
const app = createApp()

app.listen(PORT, () => {
  console.log(`User service listening on http://localhost:${PORT}`)
})
