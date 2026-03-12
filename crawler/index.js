const axios = require('axios');
const targets = require('./targets.json');
const parsers = require('./parsers.js');

async function runCrawler() {
    console.log("🚀 KHỞI ĐỘNG BOT CÀO FIRMWARE...\n");
    let finalDatabase = {};

    for (const target of targets) {
        console.log(`Đang cào: ${target.brand} ${target.model}...`);
        try {
            // 1. Tải HTML
            const { data } = await axios.get(target.url, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
            });

            // 2. Chuyển cho Parser tương ứng xử lý
            let result;
            if (target.parser_type === 'fujifilm') {
                result = await parsers.parseFujifilm(data);
            } else if (target.parser_type === 'nikon') {
                result = await parsers.parseNikon(data);
            }

            // 3. Đóng gói kết quả
            const canonicalName = `${target.brand} ${target.model}`;
            finalDatabase[canonicalName] = {
                latest: result.latest,
                release_date: "TBD", // Ta sẽ xử lý ngày tháng sau
                download_url: result.download_url,
                notes: "Tự động cập nhật bởi Bot."
            };

            console.log(`   ✅ Bắt được: ${result.latest}`);

        } catch (error) {
            console.log(`   ❌ Lỗi cào ${target.model}: ${error.message}`);
        }
    }

    console.log("\n🎯 KẾT QUẢ TỔNG HỢP:");
    console.log(JSON.stringify(finalDatabase, null, 2));

    // --- THÊM ĐOẠN LƯU FILE NÀY VÀO CUỐI HÀM runCrawler ---
    const fs = require('fs');
    const path = require('path');
    
    // Đường dẫn trỏ ngược ra thư mục api/ của project web
    const dbPath = path.join(__dirname, '../api/firmware_db.json');
    
    try {
        // Đọc data cũ (nếu có) để không bị mất các máy hãng khác chưa cào tới
        let currentData = {};
        if (fs.existsSync(dbPath)) {
            currentData = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        }

        // Ghi đè data mới lên data cũ
        const updatedData = { ...currentData, ...finalDatabase };

        // Lưu lại vào file
        fs.writeFileSync(dbPath, JSON.stringify(updatedData, null, 2));
        console.log(`\n💾 Đã lưu thành công dữ liệu mới vào: ${dbPath}`);
    } catch (err) {
        console.error("❌ Lỗi khi lưu file Database:", err.message);
    }
}

runCrawler();