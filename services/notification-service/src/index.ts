import { createApp } from './app.js'

const PORT = Number(process.env.PORT) || 3008
createApp().listen(PORT, () => {
  console.log(`Notification service listening on http://localhost:${PORT}`)
})
