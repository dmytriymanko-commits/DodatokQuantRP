// What changed in the program, the newest first. Every version gets at least one entry; the first one always
// belongs to the version in package.json and has the same name as `releaseName` there, and each has its English in ui/en.js (test/around.test.js checks this).
export const NEWS = [
  { version: "1.42.0", name: "v2.0 Beta", at: "2026-12-27", title: "Магазин зі схваленням", text: "Профіль, який ви викладаєте, з'являється в магазині після схвалення розробником. Поки він чекає, його бачите лише ви. Про рішення Dodatok повідомить, а в разі відмови покаже причину. Профілі, що вже були в магазині, лишилися." },
  { version: "1.41.0", name: "v1.9 Beta", at: "2026-12-27", title: "Розмір і рамка підказки", text: "У налаштуваннях, «Клавіші та гра», є повзунок «Розмір підказки» й перемикач «Рамка підказки». Поки Dodatok відкрито, підказку можна також потягнути за нижній правий кут." },
  { version: "1.40.0", name: "v1.8 Beta", at: "2026-12-27", title: "Інструкція й відеоурок", text: "На головній є «Питання й відповіді»: як створити бінд, увімкнути профіль, знайти статтю, змінити вигляд і що робити, коли щось не працює. Є пошук. Звідти ж відкривається відеоурок на сайті." },
  { version: "1.39.0", name: "v1.7 Beta", at: "2026-12-27", title: "Папка «Завантажені»", text: "У «Біндері» є папка для профілів, які ви завантажили з магазину, файлу або за кодом. Профіль можна ввімкнути, прибрати з біндера й повернути одним натисканням, ваші зміни не губляться." },
  { version: "1.38.0", name: "v1.6 Beta", at: "2026-12-27", title: "Картинки біндів поверх гри", text: "Dodatok тепер кожного разу наново ставить картинку поверх гри, а довге натискання клавіші її не ховає. Якщо файл картинки зник або гра займає екран повністю, програма про це скаже." },
  { version: "1.37.0", name: "v1.5 Beta", at: "2026-12-27", title: "Розмір карток біндів і прозорість", text: "У налаштуваннях, у розділі «Інтерфейс», з'явився повзунок розміру карток біндів. Прозорість тепер регулюється окремо: тло, картки та вся програма разом із текстом." },
  { version: "1.36.0", name: "v1.4 Beta", at: "2026-12-27", title: "Власна картинка на шпалерах", text: "У налаштуваннях, у розділі «Інтерфейс», можна поставити на шпалери свою картинку: з файлу, перетягуванням або через Ctrl+V. Вона займає весь планшет, а повзунок «Затемнення шпалер» допомагає, якщо текст погано видно." },
  { version: "1.35.0", name: "v1.3 Beta", at: "2026-12-27", title: "Профілі «Біндера» в одному рядку", text: "Окремого рядка «Працює в грі» більше немає. Натисніть на профіль: він відкриється, підсвітиться і працюватиме в грі. «Усі» вмикає все. Щоб працювали кілька профілів разом, натискайте на них із Ctrl." },
  { version: "1.34.0", name: "v1.2 Beta", at: "2026-12-27", title: "«Біндер» займає менше місця", text: "Верх «Біндера» став компактнішим, і біндам лишилося більше місця. З'явилася кнопка «Зображення»: оберіть картинку й клавішу, і вона покаже її поверх гри. Стрілки «Назад» і «Вперед» угорі тепер натискаються мишкою." },
  { version: "1.33.5", name: "v1.1 Beta", at: "2026-12-27", title: "Dodatok v1.1 Beta", text: "Dodatok перейшов на нові номери версій, і це перша з них. У програмі є «Біндер» із профілями та «Магазином», законодавча база й правила сервера, «Адвокат Бігль», таймери та блокнот. Оновлення й далі встановлюються самі." },
];
/** What people see instead of the number. The number itself has to grow with every release, or the programs would not update. */
export const NAMES = Object.fromEntries(NEWS.map((n) => [n.version, n.name]));
export const shownAs = (version) => NAMES[version] ?? version;

/** What this person sees: without the entries the administrator took away. */
export const visibleNews = (hidden = [], all = NEWS) => all.filter((n) => !hidden.includes(n.version));
/** Whether the newest visible entry came after the one last read. */
export function hasFresh(news, read, all = NEWS) {
  const place = (version) => all.findIndex((n) => n.version === version), last = place(read);
  return news.length > 0 && (last < 0 || place(news[0].version) < last);
}
