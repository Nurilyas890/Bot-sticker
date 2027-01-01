
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const sharp = require('sharp');

const client = new Client({
    authStrategy: new LocalAuth()
});

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('Bot stiker sudah aktif!');
});


client.on('message', async (msg) => {
    const caption = msg.body.trim();

    const isSticker = caption.toLowerCase() === '.s';
    const isSmeme = caption.toLowerCase().startsWith('.smeme');

    if (!isSticker && !isSmeme) return;

    if (!msg.hasMedia) {
        await msg.reply(
            'Kirim gambar dengan caption .s atau .smeme TEKS'
        );
        return;
    }

    try {
        const media = await msg.downloadMedia();

        if (!media || !media.mimetype.startsWith('image/')) {
            await msg.reply('Kirim gambar ya, bang!');
            return;
        }

        // Perintah .s: langsung jadikan stiker
        if (isSticker) {
            await client.sendMessage(msg.from, media, {
                sendMediaAsSticker: true,
                stickerName: 'Stiker',
                stickerAuthor: 'Wong Utara'
            });
            return;
        }

        // Perintah .smeme: tambahkan teks
        const text = caption.slice(6).trim();

        if (!text) {
            await msg.reply('Contoh: .smeme BESOK AJA');
            return;
        }

        const input = Buffer.from(media.data, 'base64');
        const metadata = await sharp(input).metadata();

        const width = metadata.width || 512;
        const height = metadata.height || 512;
        const fontSize = Math.max(32, Math.floor(width / 7));

        const safeText = text.toUpperCase()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;')
            .slice(0, 100);

        const textSvg = `
        <svg width="${width}" height="${height}">
            <style>
                .caption {
                    font-family: Impact, "Arial Black", sans-serif;
                    font-size: ${fontSize}px;
                    font-weight: 900;
                    fill: white;
                    stroke: black;
                    stroke-width: ${Math.max(3, fontSize / 10)}px;
                    stroke-linejoin: round;
                    paint-order: stroke;
                    text-anchor: middle;
                }
            </style>
            <text x="${width / 2}"
                  y="${height - fontSize * 0.7}"
                  class="caption">${safeText}</text>
        </svg>`;

        const output = await sharp(input)
            .composite([{
                input: Buffer.from(textSvg),
                top: 0,
                left: 0
            }])
            .png()
            .toBuffer();

        const sticker = new MessageMedia(
            'image/png',
            output.toString('base64'),
            'smeme.png'
        );

        await client.sendMessage(msg.from, sticker, {
            sendMediaAsSticker: true,
            stickerName: 'Smeme',
            stickerAuthor: 'Wong Utara'
        });

    } catch (error) {
        console.error('Gagal membuat stiker:', error);
        await msg.reply('Gagal bikin stiker, bang. Coba gambar lain!');
    }
});


client.initialize();
