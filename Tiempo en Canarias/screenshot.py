import asyncio
from playwright.async_api import async_playwright
import urllib.parse

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        # Mobile viewport for iOS style
        page = await browser.new_page(viewport={"width": 430, "height": 932}) 
        url = "file:///Users/Joelle/Desktop/Repos%20JS/Tiempo%20en%20Canarias/public/index.html"
        await page.goto(url)
        # Wait a bit for JS to fetch data and render
        await page.wait_for_timeout(4000)
        await page.screenshot(path="screenshot.png", full_page=True)
        await browser.close()

asyncio.run(main())
