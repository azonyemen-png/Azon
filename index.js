const express = require('express');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

const app = express();
app.use(express.json());

app.post('/scrape', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'الرابط مطلوب (URL is required)' });
    }

    let browser;
    try {
        // إعدادات المتصفح المخفي للعمل على السيرفرات السحابية (مثل Render)
        browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--window-size=1920,1080',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        const page = await browser.newPage();

        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        // منع الصور والخطوط لتخفيف الضغط على الرامات المجانية
        await page.setRequestInterception(true);
        page.on('request', (request) => {
            const blockedResources = ['image', 'stylesheet', 'media', 'font'];
            if (blockedResources.includes(request.resourceType())) {
                request.abort();
            } else {
                request.continue();
            }
        });

        // زيارة الصفحة
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        
        // انتظار إضافي للسماح بتنفيذ سكربتات المتاجر المعقدة
        await new Promise(r => setTimeout(r, 4000));

        const html = await page.content();
        
        res.json({
            success: true,
            html: html
        });

    } catch (error) {
        console.error("Scraping Error:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    } finally {
        if (browser) {
            await browser.close();
        }
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Scraper API is running on port ${PORT}`);
});
