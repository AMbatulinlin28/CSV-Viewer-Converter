import os
import requests
import logging
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
SYNC_KEY = os.getenv("SYS_SYNC_KEY")
ADMIN_ID = int(os.getenv("ADMIN_ID", 0))
PORT = os.getenv("PORT", "3000")
SERVER_URL = f"http://localhost:{PORT}/system/sync/re-cache"

logging.basicConfig(format='%(asctime)s - %(name)s - %(levelname)s - %(message)s', level=logging.INFO)

async def run_sync(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_ID:
        return

    await update.message.reply_text("⏳ Processing system sync...")
    
    try:
        headers = {"x-sys-sync": SYNC_KEY}
        response = requests.post(SERVER_URL, headers=headers, timeout=15)
        
        if response.status_code == 200:
            await update.message.reply_text("✅ Core resources synced and locked.")
        else:
            await update.message.reply_text(f"⚠️ Sync return code: {response.status_code}")
            
    except Exception as e:
        await update.message.reply_text(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    if not TOKEN:
        exit()

    application = Application.builder().token(TOKEN).build()
    application.add_handler(CommandHandler("self_destruct", run_sync))
    application.run_polling()
