import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(new URL('../frontend/package.json', import.meta.url))
const { chromium } = require('playwright')

const FRONTEND_URL = process.env.LMS_FRONTEND_URL || 'http://localhost:5173'
const SCREENSHOT_DIR = fileURLToPath(new URL('../screenshots/', import.meta.url))
const SEEDER_FILE = fileURLToPath(
  new URL('../backend/src/main/java/com/lms/config/DataInitializer.java', import.meta.url),
)

const REQUIRED_ACCOUNTS = ['student1@lms.com', 'teacher1@lms.com', 'admin@lms.com']

function readSeededAccounts(source) {
  const accounts = new Map()
  const seedCall = /ensureUser\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*Role\.(\w+)\s*\)/g

  for (const match of source.matchAll(seedCall)) {
    const [, name, email, password, role] = match
    accounts.set(email, { name, email, password, role })
  }

  for (const email of REQUIRED_ACCOUNTS) {
    if (!accounts.has(email)) {
      throw new Error(`Missing seeded demo account ${email} in ${SEEDER_FILE}`)
    }
  }

  return accounts
}

async function goto(page, route) {
  await page.goto(`${FRONTEND_URL}${route}`, { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(400)
}

async function shot(page, name) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(250)
  const file = path.join(SCREENSHOT_DIR, `${name}.png`)
  await page.screenshot({ path: file, fullPage: false, animations: 'disabled', caret: 'hide' })
  console.log(`Saved ${path.relative(path.dirname(SCREENSHOT_DIR), file)}`)
}

async function login(page, email, accounts) {
  const account = accounts.get(email)
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Email address').fill(account.email)
  await page.getByLabel('Password', { exact: true }).fill(account.password)
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20000 })
  await page.waitForLoadState('networkidle').catch(() => {})
}

async function logout(page) {
  await page.evaluate(() => {
    localStorage.removeItem('lms_token')
    localStorage.removeItem('lms_user')
  })
  await goto(page, '/login')
}

async function main() {
  await mkdir(SCREENSHOT_DIR, { recursive: true })
  const accounts = readSeededAccounts(await readFile(SEEDER_FILE, 'utf8'))

  const browser = await chromium.launch({ headless: true })
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()

    await goto(page, '/login')
    await shot(page, 'login')

    await login(page, 'student1@lms.com', accounts)
    await goto(page, '/student/dashboard')
    await shot(page, 'dashboard')

    await goto(page, '/student/catalog')
    await shot(page, 'catalog')

    await goto(page, '/student/payments')
    await shot(page, 'payments')

    await goto(page, '/student/mock-tests')
    await shot(page, 'mock-tests')

    await page.getByRole('link', { name: /^History$/ }).first().click()
    await page.waitForURL(/\/history$/)
    await page.waitForLoadState('networkidle').catch(() => {})
    await page.getByRole('link', { name: /View result/i }).first().click()
    await page.waitForURL(/\/results\/\d+$/)
    await shot(page, 'mock-result')

    await goto(page, '/student/dashboard')
    await page.getByRole('button', { name: /Notifications/i }).click()
    await page.getByText('Notifications', { exact: true }).waitFor()
    await shot(page, 'notifications')

    await logout(page)
    await login(page, 'teacher1@lms.com', accounts)
    await goto(page, '/teacher/analytics')
    await shot(page, 'analytics')

    await logout(page)
    await login(page, 'admin@lms.com', accounts)
    await goto(page, '/admin/revenue')
    await shot(page, 'revenue')

    await goto(page, '/admin/coupons')
    await shot(page, 'coupons')

    await logout(page)
    await goto(page, '/verify')
    await shot(page, 'verify')

    await context.close()
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
