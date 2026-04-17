import { createBot, createSender } from '@solncebro/telegram-engine';
import { reportAppError } from '../utils/report.utils';

const botToken = process.env.TELEGRAM_BOT_TOKEN ?? '';
const reportChatId = process.env.TELEGRAM_REPORT_CHAT_ID ?? '';

const botInstance = createBot({ botToken, botName: 'cryptoquant-parser' });

const telegramSender = createSender({
  getBot: () => botInstance.bot,
});

const TELEGRAM_MESSAGE_MAX_LENGTH = 3500;
const TRUNCATION_SUFFIX = '\n\n... (message truncated)';

function truncateMessage(message: string): string {
  if (message.length <= TELEGRAM_MESSAGE_MAX_LENGTH) {
    return message;
  }

  return (
    message.slice(0, TELEGRAM_MESSAGE_MAX_LENGTH - TRUNCATION_SUFFIX.length) + TRUNCATION_SUFFIX
  );
}

async function sendTelegramReport(message: string): Promise<void> {
  if (!botToken || !reportChatId) {
    return;
  }

  try {
    await telegramSender.sendMessage({
      message: truncateMessage(message),
      peer: reportChatId,
    });
  } catch (error) {
    reportAppError('Failed to send Telegram report', error);
  }
}

export { sendTelegramReport };
