const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const cors = require('cors'); // أضفنا هذا السطر

const app = express();
app.use(cors()); // أضفنا هذا السطر

const app = express();
const upload = multer({ dest: 'uploads/' });
app.use(express.static('public'));

// دالة لقراءة الملفات واستخراج الروابط
function extractLinksAndCode(dir, regex, codeFiles) {
    let urls = new Set();
    
    function walk(currentDir) {
        if (!fs.existsSync(currentDir)) return;
        const files = fs.readdirSync(currentDir);
        
        for (const file of files) {
            const fullPath = path.join(currentDir, file);
            const stat = fs.statSync(fullPath);

            if (stat.isDirectory()) {
                walk(fullPath);
            } else if (stat.isFile()) {
                if (file.endsWith('.smali') || file.endsWith('.java') || file.endsWith('.xml')) {
                    try {
                        const content = fs.readFileSync(fullPath, 'utf8');
                        // استخراج الروابط
                        let match;
                        while ((match = regex.exec(content)) !== null) {
                            // تجاهل روابط النظام المعروفة
                            if (!match[0].includes('schemas.android.com') && !match[0].includes('creativecommons.org') && !match[0].includes('w3.org')) {
                                urls.add(match[0]);
                            }
                        }
                        // حفظ عينات من الكود
                        if (codeFiles.length < 5 && (file.endsWith('.smali') || file.endsWith('.java')) && content.length > 200) {
                            codeFiles.push({ name: file, content: content.substring(0, 1500) + '\n...' });
                        }
                    } catch (e) {}
                }
            }
        }
    }
    walk(dir);
    return urls;
}

app.post('/analyze', upload.single('apk'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded.');
    
    const apkPath = req.file.path;
    const outDir = `out_${Date.now()}`;

    exec(`jadx -d ${outDir} ${apkPath}`, (error, stdout, stderr) => {
        if (error) return res.status(500).send(`Error: ${stderr}`);

        let permissions = [];
        let urls = new Set();
        let codeSnippets = [];

        // استخراج الأذونات
        try {
            const manifestPath = path.join(outDir, 'resources', 'AndroidManifest.xml');
            if (fs.existsSync(manifestPath)) {
                const manifest = fs.readFileSync(manifestPath, 'utf8');
                const permRegex = /uses-permission android:name="([^"]+)"/g;
                let match;
                while ((match = permRegex.exec(manifest)) !== null) {
                    permissions.push(match[1]);
                }
            }
        } catch (e) {}

        // استخراج الروابط والأكواد
        try {
            const urlRegex = /https?:\/\/[^\s"'<>()]+/g;
            const sourcesDir = path.join(outDir, 'sources');
            urls = extractLinksAndCode(sourcesDir, urlRegex, codeSnippets);
        } catch (e) {}

        res.json({ 
            message: 'Decompiled and analyzed successfully!', 
            permissions: permissions,
            urls: Array.from(urls).slice(0, 20),
            codeSnippets: codeSnippets
        });

        fs.unlinkSync(apkPath); 
    });
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
