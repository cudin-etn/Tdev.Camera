const cheerio = require('cheerio');
const axios = require('axios'); // Thêm axios để Bot tự nhảy trang

// --- HÀM CÀO FUJIFILM ---
async function parseFujifilm(html) {
    const $ = cheerio.load(html);
    const pageText = $('body').text().replace(/\s+/g, ' ');
    
    const versionMatch = pageText.match(/Ver(?:sion)?\.?\s*:?\s*(\d+\.\d+)/i);
    const latest = versionMatch ? `v${versionMatch[1]}` : "N/A";
    
    const download_url = $('.download-btn').attr('href') || $('a[href$=".DAT"]').attr('href') || "N/A";
    
    return { latest, download_url };
}

// --- HÀM CÀO NIKON ---
async function parseNikon(html) {
    let latest = "N/A";
    let download_url = "N/A";

    // 1. Tìm link dẫn vào trang chi tiết trước
    const linkMatch = html.match(/href="([^"]*\/download\/fw\/[^"]+)"/i);
    
    if (linkMatch) {
        const detailPath = linkMatch[1];
        const detailUrl = `https://downloadcenter.nikonimglib.com${detailPath}`;
        
        try {
            // 2. Chui vào trang Detail
            const { data: detailHtml } = await axios.get(detailUrl);
            const $$ = cheerio.load(detailHtml);
            const detailText = $$('body').text().replace(/\s+/g, ' ');

            // 3. Moi Version từ trang Detail (Chuẩn xác 100%)
            const versionMatch = detailText.match(/(?:Firmware|Ver(?:sion)?)[^\d]*(\d+\.\d+)/i);
            if (versionMatch) {
                latest = `v${versionMatch[1]}`;
            }
            
            // 4. Moi link tải
            const fileHref = $$('a[href$=".bin"], a[href$=".exe"], a[href$=".dmg"]').attr('href');
            if (fileHref) {
                download_url = fileHref.startsWith('http') ? fileHref : `https://downloadcenter.nikonimglib.com${fileHref}`;
            } else {
                download_url = detailUrl;
            }
        } catch (error) {
            console.log("   ⚠️ Lỗi khi chui vào ổ Nikon:", error.message);
        }
    }

    return { latest, download_url };
}

module.exports = { parseFujifilm, parseNikon };