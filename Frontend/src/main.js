import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

import Oruga from '@oruga-ui/oruga-next'
import { bootstrapConfig } from '@oruga-ui/theme-bootstrap'

import "bootstrap/dist/css/bootstrap.min.css"
import "bootstrap"

import '@mdi/font/css/materialdesignicons.min.css'

const app = createApp(App)

app.use(router)
app.use(Oruga, bootstrapConfig)

app.mount('#app')