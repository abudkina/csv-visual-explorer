import './styles/main.css';
import { App } from './app';
import { logger } from './lib/logger';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Корневой элемент #app не найден.');
}

try {
  new App(root);
  logger.info('Приложение запущено');
} catch (err) {
  logger.error('Критическая ошибка запуска', err);
  root.innerHTML =
    '<p role="alert" style="padding:2rem;font-family:sans-serif">Не удалось запустить приложение. Обновите страницу.</p>';
}
