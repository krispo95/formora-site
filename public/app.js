/* Formora landing page — language, the App Store link, and the motion.
   One file, no dependencies: the page has to open from a file:// URL and
   land in under a second on a phone on 3G. */

/* ═══════════════════════════ 1. strings ═══════════════════════════ */
/* English is the source language and also lives in the markup, so the
   page reads correctly with JavaScript off. Translations go here as
   whole dictionaries: add `ru: { ... }` with the same keys and the
   language switch appears by itself. */

const STRINGS = {
  en: {
    "doc.title": "Formora — Body Progress Tracker for iPhone",
    "doc.lang": "en",
    "doc.description": "Track your weight, body measurements and progress photos together on your iPhone, with optional cycle and medication tracking for context. No account required.",
    "alt.home": "The Formora home screen: today's weight, a goal ring and a card headed “Formora noticed”.",
    "alt.cycle": "A weight chart with estimated cycle phases shown as colored bands underneath.",
    "alt.measure": "The new entry form, with the left and right biceps on separate rows.",
    "alt.photo": "Camera preview with a semi-transparent previous photo to help match the pose.",
    "alt.meds": "The medication screen: an estimated medication curve, the current dose and weight since the first dose.",
    "alt.dark": "Formora in dark mode, showing the medication screen.",
    "aria.site": "Site",
    "aria.lang": "Language",
    "aria.links": "Formora links",
    "cta.short": "App Store",
    "cta.pre": "Download on the",
    "cta.store": "App Store",
    "hero.eyebrow": "Body progress tracker for iPhone",
    "hero.title": "See your progress beyond the scale.",
    "hero.lead": "Track your weight, body measurements and progress photos together. See how your body changes over time, with optional menstrual cycle and medication tracking for more context.",
    "hero.fineprint": "Free to download · No account required · iPhone with iOS 17.6 or later",
    "cycle.eyebrow": "Cycle tracking (optional)",
    "cycle.title": "Understand weight changes throughout your cycle.",
    "cycle.body": "See your recorded period dates and estimated cycle phases on your charts. Compare measurements taken at similar points in your cycle and look for patterns over time. Import period data from Apple Health or enter it manually.",
    "cycle.aside": "Cycle phases are estimates based on your average cycle length. They do not confirm ovulation and are not a medical prediction.",
    "measure.eyebrow": "Body measurements",
    "measure.title": "Track each measurement separately.",
    "measure.body": "Log your waist, hips, chest, shoulders and more, with separate measurements for your left and right arms and legs. Add custom measurements with your own icon and color.",
    "measure.aside": "The ruler picker moves in 0.1 steps, and Formora flags entries that look unusual, such as a sudden large jump or a value in the wrong unit.",
    "tape.eyebrow": "Measuring guide",
    "tape.title": "Measure consistently, compare with confidence.",
    "tape.caption": "waist · 81.4 cm six months earlier",
    "tape.where.label": "Where to measure",
    "tape.where": "Wrap the tape around the narrowest part of your waist, usually just above the belly button.",
    "tape.how.label": "How to measure",
    "tape.how": "Stand straight and breathe out gently. The tape should lie flat against your skin without digging in.",
    "tape.avoid.label": "Common mistakes",
    "tape.avoid": "Pulling your stomach in, or measuring right after a meal.",
    "tape.aside": "Each measurement in the app includes a visual guide showing where to place the tape and how to stand. Use the same technique each time to make comparisons more reliable.",
    "notice.eyebrow": "Insights",
    "notice.title": "Insights based on your own data.",
    "notice.body": "Formora highlights patterns in your records, such as a stable weight alongside changing measurements, changes in your weight trend and progress toward your goal, including an estimate of when you may reach it at the current trend. Each observation shows the time period and number of records behind it. You can turn insights off in Settings.",
    "notice.card.title": "Formora noticed · example",
    "notice.card1": "Your weight has remained stable while your waist measurement has decreased",
    "notice.card1.evidence": "Based on 23 records over the last 12 weeks.",
    "notice.card2": "Your weight trend has been relatively stable for the past month",
    "notice.card2.evidence": "Based on 18 records over the last 8 weeks.",
    "notice.card3": "Your waist has changed more than your other measurements over the past three months",
    "notice.card3.evidence": "Based on 41 records over the last 13 weeks.",
    "photo.eyebrow": "Progress photos",
    "photo.title": "Take progress photos you can actually compare.",
    "photo.body": "A semi-transparent overlay of your previous photo, a grid, a level and a timer help you match your pose and camera position. Import photos from your library, and Formora suggests the angle: front, side or back. Compare two photos side by side, or with a slider in Formora Pro.",
    "photo.aside": "Before you share a before-and-after card, you can pixelate your face. Your saved photos are not changed.",
    "meds.eyebrow": "If you take a GLP-1 medication",
    "meds.title": "Keep your medication history alongside your weight.",
    "meds.body": "Log your doses and view them together with your weight and measurements. Formora can show an estimate of how much medication is still active, based on published half-life data, together with your next scheduled dose. This is a mathematical estimate, not a blood concentration measurement, and not guidance on when or how much to take.",
    "meds.aside": "Supports semaglutide (injection or tablet), tirzepatide, liraglutide and dulaglutide. Medication logging is free; the estimated curve and dose analysis are part of Formora Pro.",
    "privacy.eyebrow": "Privacy",
    "privacy.title": "Your health data is yours.",
    "privacy.body": "Formora stores your measurements, photos and other records on your iPhone. An encrypted backup to your own iCloud is on by default and keeps your iPhones in sync, without a Formora account. Restoring on a new iPhone requires iCloud Keychain.",
    "privacy.aside": "Up to seven daily and four weekly backups help you recover earlier versions if needed. You can turn off anonymous usage analytics in Settings. The Privacy Policy explains backups, analytics, purchases and deleting your data.",
    "faq.title": "Before you download",
    "faq.q1": "Is it free?",
    "faq.a1": "You can get started for free. The free plan includes up to 5 measurement types at a time, records from the last 90 days, progress photos (3 to start, then 2 every 30 days), charts and cycle phases. Formora Pro unlocks your full history, unlimited measurements and photos, body fat and advanced metrics, correlations, cycle analysis, the estimated medication curve and CSV and PDF export. Medication logging is free.",
    "faq.q2": "Do I have to track my cycle?",
    "faq.a2": "No. Cycle tracking is optional and stays off unless you turn it on. You can use all other features without it and change this anytime in Settings.",
    "faq.q3": "What happens to my data?",
    "faq.a3": "Your records are stored on your iPhone, and an encrypted copy goes to your own iCloud unless you turn backup off. There is no Formora account, and no Formora server holds your records. Formora Pro exports measurements as CSV or PDF; the free plan can save a backup file of your measurements. Removing data from your iPhone and from iCloud are separate steps described in the Privacy Policy.",
    "faq.q4": "How can I get consistent measurements?",
    "faq.a4": "Use the same measuring technique each time. Formora includes illustrated guides for each area and can flag unusual values.",
    "faq.q5": "Is there an Android version?",
    "faq.a5": "Formora is currently available only for iPhone with iOS 17.6 or later. There is no Android version at the moment.",
    "faq.q6": "Is any of this medical advice?",
    "faq.a6": "No. Formora is intended for personal tracking, not diagnosis or treatment. Estimates and trends are not medical measurements, and the estimated medication curve does not show the level of a drug in your blood. Discuss medication decisions with your healthcare professional. Where the app states a health fact, such as a BMI category or a waist-to-hip threshold, it names the publisher and links the document.",
    "final.title": "Built by an independent developer.",
    "final.body": "I'm Kristina, the developer behind Formora. I built it to make it easier to understand changes in my own body. I personally read feedback and support emails.",
    "final.about": "About the developer",
    "foot.privacy": "Privacy",
    "foot.terms": "Terms",
    "nav.tools": "Tools",
    "nav.guides": "Guides",
    "foot.tools": "Free tools",
    "foot.guides": "Guides",
    "foot.support": "Support",
    "foot.author": "Kristina",
    "foot.note": "Formora is not affiliated with or endorsed by Novo Nordisk, Eli Lilly or any other manufacturer.",

    /* Links that differ per language. The legal pages live in their own
       repository and are named privacy.html / privacy.ru.html / privacy.es.html. */
    "url.privacy": "https://krispo95.github.io/formora-legal/privacy.html",
    "url.terms": "https://krispo95.github.io/formora-legal/terms.html",
  },

  ru: {
    "doc.title": "Formora — трекер веса, замеров и фото",
    "doc.lang": "ru",
    "doc.description": "Отслеживай вес, замеры и фото прогресса в одном месте на iPhone, а при желании добавляй данные о цикле и приёме препаратов. Без регистрации.",
    "alt.home": "Главный экран Formora: вес за сегодня, кольцо прогресса к цели и карточка «Formora заметила».",
    "alt.cycle": "График веса, под которым цветными полосами показаны предполагаемые фазы цикла.",
    "alt.measure": "Форма новой записи: левый и правый бицепс отдельными строками.",
    "alt.photo": "Предыдущая фотография полупрозрачно наложена на изображение с камеры.",
    "alt.meds": "Экран препарата: расчётная кривая, текущая доза и вес с начала приёма.",
    "alt.dark": "Formora в тёмной теме, экран препарата.",
    "aria.site": "Разделы сайта",
    "aria.lang": "Язык",
    "aria.links": "Ссылки Formora",
    "cta.short": "App Store",
    "cta.pre": "Загрузить в",
    "cta.store": "App Store",
    "hero.eyebrow": "Трекер изменений тела для iPhone",
    "hero.title": "Замечай изменения, которые не видны на весах.",
    "hero.lead": "Отслеживай вес, замеры и фото в одном месте. Смотри, как меняется твоё тело со временем, а при желании добавляй данные о менструальном цикле и приёме препаратов.",
    "hero.fineprint": "Бесплатная загрузка · Без регистрации · iPhone с iOS 17.6 и новее",
    "cycle.eyebrow": "Учёт цикла (по желанию)",
    "cycle.title": "Отслеживай изменения веса в течение цикла.",
    "cycle.body": "На графиках видны отмеченные дни менструации и предполагаемые фазы цикла. Сравнивай замеры, сделанные в схожие дни разных циклов, и наблюдай за тенденциями. Даты можно импортировать из приложения «Здоровье» или ввести вручную.",
    "cycle.aside": "Фазы рассчитываются приблизительно, по средней длине цикла. Они не подтверждают овуляцию и не являются медицинским прогнозом.",
    "measure.eyebrow": "Замеры",
    "measure.title": "Все замеры — по отдельности.",
    "measure.body": "Записывай обхваты талии, бёдер, груди, плеч и других частей тела. Замеры левой и правой рук и ног ведутся отдельно. Добавляй собственные показатели с выбранными иконками и цветами.",
    "measure.aside": "Шкала позволяет вводить значения с шагом 0,1, а приложение обращает внимание на необычные записи, например резкий скачок или значение в других единицах.",
    "tape.eyebrow": "Как измерять",
    "tape.title": "Измеряй одинаково, чтобы сравнивать точнее.",
    "tape.caption": "талия · полгода назад было 81,4 см",
    "tape.where.label": "Где измерять",
    "tape.where": "Оберни ленту вокруг самого узкого места талии, обычно чуть выше пупка.",
    "tape.how.label": "Как измерять",
    "tape.how": "Встань прямо и спокойно выдохни. Лента должна лежать ровно и касаться кожи, но не врезаться.",
    "tape.avoid.label": "Частые ошибки",
    "tape.avoid": "Втянутый живот и замер сразу после еды.",
    "tape.aside": "Для каждого замера в приложении есть иллюстрация и подсказки: где расположить ленту, как встать и каких ошибок избегать. Старайся повторять измерение одним и тем же способом.",
    "notice.eyebrow": "Наблюдения",
    "notice.title": "Наблюдения на основе твоих данных.",
    "notice.body": "Formora помогает замечать закономерности: например, когда вес стабилен, а замеры меняются, когда меняется общий тренд веса и как продвигается цель, включая оценку того, когда её можно достичь при текущем тренде. Для каждого наблюдения указан период и количество записей, на которых оно основано. Наблюдения можно отключить в настройках.",
    "notice.card.title": "Formora заметила · пример",
    "notice.card1": "Вес остаётся стабильным, а обхват талии уменьшился",
    "notice.card1.evidence": "Основано на 23 записях за последние 12 нед.",
    "notice.card2": "Тренд веса остаётся относительно стабильным последний месяц",
    "notice.card2.evidence": "Основано на 18 записях за последние 8 нед.",
    "notice.card3": "За последние три месяца обхват талии изменился сильнее других замеров",
    "notice.card3.evidence": "Основано на 41 записи за последние 13 нед.",
    "photo.eyebrow": "Фото прогресса",
    "photo.title": "Делай фото, которые удобно сравнивать.",
    "photo.body": "Полупрозрачный предыдущий снимок, сетка, уровень и таймер помогут повторить позу и положение камеры. Импортируй фотографии из галереи, и Formora предложит ракурс: спереди, сбоку или сзади. Сравнивай два снимка рядом, а в Formora Pro — ещё и с помощью слайдера.",
    "photo.aside": "Перед тем как поделиться карточкой «до и после», можно скрыть лицо пикселизацией. Сохранённые фотографии при этом не меняются.",
    "meds.eyebrow": "Если ты принимаешь препарат GLP-1",
    "meds.title": "История приёма препаратов и динамика веса.",
    "meds.body": "Записывай дозировки и просматривай их вместе с динамикой веса и замеров. Formora может показать расчётную оценку того, сколько препарата ещё действует, на основе опубликованных данных о периоде полувыведения, а также дату следующего запланированного приёма. Это приблизительная математическая модель, а не измерение концентрации в крови и не рекомендация по дозировке.",
    "meds.aside": "Поддерживаются семаглутид (укол или таблетка), тирзепатид, лираглутид и дулаглутид. Журнал приёма бесплатный, расчётная кривая и анализ доз входят в Formora Pro.",
    "privacy.eyebrow": "Конфиденциальность",
    "privacy.title": "Твои данные — под твоим контролем.",
    "privacy.body": "Замеры, фото и другие записи хранятся на iPhone. Зашифрованная резервная копия в твоём iCloud включена по умолчанию и синхронизирует данные между твоими iPhone без регистрации в Formora. Для восстановления на новом iPhone нужна связка ключей iCloud.",
    "privacy.aside": "До семи ежедневных и четырёх еженедельных резервных копий позволяют вернуть более раннюю версию данных. Анонимную статистику использования можно отключить в настройках. Подробнее о резервных копиях, статистике, покупках и удалении данных — в политике конфиденциальности.",
    "faq.title": "Перед тем как скачать",
    "faq.q1": "Это бесплатно?",
    "faq.a1": "Начать можно бесплатно. В бесплатной версии доступны до 5 типов замеров одновременно, записи за последние 90 дней, фото прогресса (сначала 3, затем по 2 каждые 30 дней), графики и фазы цикла. Formora Pro открывает всю историю, безлимитные замеры и фото, процент жира и расширенные показатели, корреляции, анализ цикла, расчётную кривую препарата и экспорт в CSV и PDF. Журнал приёма препаратов бесплатный.",
    "faq.q2": "Обязательно ли вести учёт цикла?",
    "faq.a2": "Нет. Учёт цикла необязателен и выключен, пока ты его не включишь. Остальные функции работают без него, а изменить настройку можно в любой момент.",
    "faq.q3": "Что будет с моими данными?",
    "faq.a3": "Записи хранятся на iPhone, а зашифрованная копия уходит в твой iCloud, если не отключить резервное копирование. Регистрации в Formora нет, и наши серверы твои записи не хранят. В Formora Pro замеры можно экспортировать в CSV или PDF, а в бесплатной версии — сохранить файл резервной копии замеров. Удаление данных с iPhone и из iCloud — отдельные шаги, они описаны в политике конфиденциальности.",
    "faq.q4": "Как измерять, чтобы сравнения были точнее?",
    "faq.a4": "Повторяй замеры одним способом. В приложении есть иллюстрации для каждой зоны и предупреждения о необычных значениях.",
    "faq.q5": "Есть версия для Android?",
    "faq.a5": "Сейчас Formora доступна только на iPhone с iOS 17.6 и новее. Версии для Android пока нет.",
    "faq.q6": "Это медицинские советы?",
    "faq.a6": "Нет. Formora предназначена для личного отслеживания данных и не заменяет диагностику или лечение. Расчётные показатели и тенденции не являются медицинскими измерениями, а расчётная кривая препарата не показывает его уровень в крови. Решения о лечении обсуди с врачом. Там, где приложение приводит факт о здоровье, например категорию ИМТ или порог отношения талии к бёдрам, оно называет источник и даёт ссылку на документ.",
    "final.title": "Formora — проект независимого разработчика.",
    "final.body": "Я Кристина, создательница Formora. Мне хотелось лучше понимать изменения собственного тела, поэтому я разработала это приложение. Я сама читаю отзывы и отвечаю на письма.",
    "final.about": "О разработчице",
    "foot.privacy": "Конфиденциальность",
    "foot.terms": "Условия",
    "nav.tools": "Инструменты (EN)",
    "nav.guides": "Статьи (EN)",
    "foot.tools": "Бесплатные инструменты (на англ.)",
    "foot.guides": "Статьи (на англ.)",
    "foot.support": "Поддержка",
    "foot.author": "Кристина",
    "foot.note": "Formora не связана с Novo Nordisk, Eli Lilly и другими производителями и не одобрена ими.",

    "url.privacy": "https://krispo95.github.io/formora-legal/privacy.ru.html",
    "url.terms": "https://krispo95.github.io/formora-legal/terms.ru.html",
  },

  es: {
    "doc.title": "Formora — seguimiento de peso, medidas y fotos",
    "doc.lang": "es",
    "doc.description": "Registra tu peso, tus medidas y tus fotos de seguimiento en tu iPhone y, si quieres, añade el seguimiento del ciclo y de la medicación. Sin cuenta.",
    "alt.home": "La pantalla de inicio de Formora: el peso de hoy, el anillo del objetivo y una tarjeta «Lo que ha notado Formora».",
    "alt.cycle": "Un gráfico de peso con las fases estimadas del ciclo debajo, en bandas de color.",
    "alt.measure": "El formulario de nuevo registro, con el bíceps izquierdo y el derecho en filas distintas.",
    "alt.photo": "Vista de la cámara con la foto anterior semitransparente.",
    "alt.meds": "La pantalla de medicación: la curva estimada, la dosis actual y el peso desde la primera dosis.",
    "alt.dark": "Formora en modo oscuro, en la pantalla de medicación.",
    "aria.site": "Sitio",
    "aria.lang": "Idioma",
    "aria.links": "Enlaces de Formora",
    "cta.short": "App Store",
    "cta.pre": "Descargar en la",
    "cta.store": "App Store",
    "hero.eyebrow": "Seguimiento corporal para iPhone",
    "hero.title": "Descubre tu progreso más allá de la báscula.",
    "hero.lead": "Registra tu peso, tus medidas y tus fotos en un solo lugar. Observa cómo cambia tu cuerpo con el tiempo y, si quieres, añade el seguimiento de tu ciclo menstrual y tu medicación.",
    "hero.fineprint": "Descarga gratuita · Sin cuenta · iPhone con iOS 17.6 o posterior",
    "cycle.eyebrow": "Seguimiento del ciclo (opcional)",
    "cycle.title": "Entiende cómo cambia tu peso a lo largo del ciclo.",
    "cycle.body": "Consulta las fechas de menstruación registradas y las fases estimadas del ciclo en tus gráficos. Compara medidas de momentos similares de distintos ciclos y observa patrones con el tiempo. Importa los datos de la app Salud o introdúcelos manualmente.",
    "cycle.aside": "Las fases son estimaciones basadas en la duración media de tu ciclo. No confirman la ovulación ni son una predicción médica.",
    "measure.eyebrow": "Medidas corporales",
    "measure.title": "Registra cada medida por separado.",
    "measure.body": "Anota los perímetros de cintura, cadera, pecho, hombros y otros. Registra las medidas de los brazos y las piernas por separado, a izquierda y derecha. Añade medidas personalizadas con su icono y color.",
    "measure.aside": "El selector avanza de 0,1 en 0,1, y la app avisa si un valor parece inusual, por ejemplo un salto brusco o una unidad equivocada.",
    "tape.eyebrow": "Cómo medir",
    "tape.title": "Mide de forma consistente.",
    "tape.caption": "cintura · hace seis meses: 81,4 cm",
    "tape.where.label": "Dónde medir",
    "tape.where": "Rodea con la cinta la parte más estrecha de la cintura, normalmente un poco por encima del ombligo.",
    "tape.how.label": "Cómo medir",
    "tape.how": "Ponte de pie y suelta el aire con calma. La cinta debe quedar plana sobre la piel, sin apretar.",
    "tape.avoid.label": "Errores habituales",
    "tape.avoid": "Meter la barriga o medir justo después de comer.",
    "tape.aside": "Cada medida incluye una ilustración e indicaciones para colocar la cinta, adoptar la postura y evitar errores. Repite la medición del mismo modo para poder comparar los resultados.",
    "notice.eyebrow": "Observaciones",
    "notice.title": "Observaciones a partir de tus datos.",
    "notice.body": "Formora te ayuda a identificar patrones: por ejemplo, un peso estable mientras cambian tus medidas, cambios en la tendencia de peso y avances hacia tu objetivo, con una estimación de cuándo podrías alcanzarlo si se mantiene la tendencia. Cada observación indica el periodo y cuántos registros se han analizado. Puedes desactivar las observaciones en los ajustes.",
    "notice.card.title": "Lo que ha notado Formora · ejemplo",
    "notice.card1": "Tu peso se ha mantenido estable mientras el perímetro de tu cintura ha disminuido",
    "notice.card1.evidence": "Basado en 23 registros de las últimas 12 semanas.",
    "notice.card2": "La tendencia de tu peso se ha mantenido relativamente estable durante el último mes",
    "notice.card2.evidence": "Basado en 18 registros de las últimas 8 semanas.",
    "notice.card3": "En los últimos tres meses, tu cintura ha cambiado más que tus otras medidas",
    "notice.card3.evidence": "Basado en 41 registros de las últimas 13 semanas.",
    "photo.eyebrow": "Fotos de seguimiento",
    "photo.title": "Haz fotos de seguimiento fáciles de comparar.",
    "photo.body": "La foto anterior superpuesta, la cuadrícula, el nivel y el temporizador te ayudan a repetir la postura y la posición de la cámara. Importa fotos de tu galería y Formora te sugiere el ángulo: frente, perfil o espalda. Compara dos imágenes en paralelo o, con Formora Pro, con un deslizador.",
    "photo.aside": "Antes de compartir una tarjeta de antes y después, puedes pixelar tu rostro. Tus fotos guardadas no se modifican.",
    "meds.eyebrow": "Si tomas un medicamento GLP-1",
    "meds.title": "Consulta tu historial de medicación junto a tu peso.",
    "meds.body": "Registra las dosis y consúltalas junto a tu peso y tus medidas. Formora puede mostrar una estimación de cuánto medicamento sigue activo, basada en datos publicados sobre su semivida, además de la fecha de la próxima dosis programada. Es una estimación matemática, no una medición de la concentración en sangre ni una recomendación sobre la dosis.",
    "meds.aside": "Compatible con semaglutida (inyección o pastilla), tirzepatida, liraglutida y dulaglutida. El registro de medicación es gratuito; la curva estimada y el análisis de dosis forman parte de Formora Pro.",
    "privacy.eyebrow": "Privacidad",
    "privacy.title": "Tus datos de salud, bajo tu control.",
    "privacy.body": "Formora guarda tus medidas, fotos y otros registros en tu iPhone. La copia de seguridad cifrada en tu propio iCloud está activada por defecto y mantiene sincronizados tus iPhone, sin crear una cuenta de Formora. Para restaurar en un iPhone nuevo necesitas el llavero de iCloud.",
    "privacy.aside": "Se conservan hasta siete copias diarias y cuatro semanales para recuperar versiones anteriores si lo necesitas. Puedes desactivar las estadísticas de uso anónimas en los ajustes. La política de privacidad explica las copias, la analítica, las compras y la eliminación de datos.",
    "faq.title": "Antes de descargarla",
    "faq.q1": "¿Es gratis?",
    "faq.a1": "Puedes empezar gratis. El plan gratuito incluye hasta 5 tipos de medidas a la vez, los registros de los últimos 90 días, fotos de seguimiento (3 al empezar y luego 2 cada 30 días), gráficos y fases del ciclo. Formora Pro desbloquea todo tu historial, medidas y fotos sin límite, grasa corporal y métricas avanzadas, correlaciones, el análisis del ciclo, la curva estimada de medicación y la exportación a CSV y PDF. El registro de medicación es gratuito.",
    "faq.q2": "¿Tengo que hacer el seguimiento del ciclo?",
    "faq.a2": "No. El seguimiento del ciclo es opcional y está desactivado hasta que lo actives. Puedes usar el resto de funciones sin él y cambiarlo cuando quieras en los ajustes.",
    "faq.q3": "¿Qué pasa con mis datos?",
    "faq.a3": "Tus registros se guardan en tu iPhone y se envía una copia cifrada a tu propio iCloud, salvo que desactives la copia de seguridad. No hay cuenta de Formora y ningún servidor de Formora guarda tus registros. Con Formora Pro puedes exportar tus medidas a CSV o PDF; el plan gratuito permite guardar un archivo de copia de tus medidas. Borrar los datos del iPhone y de iCloud son pasos distintos, descritos en la política de privacidad.",
    "faq.q4": "¿Cómo puedo medir de forma consistente?",
    "faq.a4": "Utiliza la misma técnica cada vez. Formora incluye guías ilustradas y puede avisarte si detecta un valor inusual.",
    "faq.q5": "¿Hay versión para Android?",
    "faq.a5": "Por ahora, Formora solo está disponible para iPhone con iOS 17.6 o posterior. No hay versión para Android.",
    "faq.q6": "¿Esto es consejo médico?",
    "faq.a6": "No. Formora está pensada para el seguimiento personal, no para el diagnóstico ni el tratamiento. Las estimaciones y tendencias no son mediciones clínicas, y la curva estimada de medicación no muestra el nivel del fármaco en sangre. Consulta las decisiones sobre medicación con tu profesional sanitario. Cuando la app indica un dato de salud, como una categoría de IMC o un umbral de cintura-cadera, cita la fuente y enlaza el documento.",
    "final.title": "Una app creada por una desarrolladora independiente.",
    "final.body": "Soy Kristina, la creadora de Formora. La hice para entender mejor los cambios en mi propio cuerpo. Leo personalmente los comentarios y respondo a las consultas de soporte.",
    "final.about": "Sobre la desarrolladora",
    "foot.privacy": "Privacidad",
    "foot.terms": "Términos",
    "nav.tools": "Herramientas (EN)",
    "nav.guides": "Guías (EN)",
    "foot.tools": "Herramientas gratis (en inglés)",
    "foot.guides": "Guías (en inglés)",
    "foot.support": "Soporte",
    "foot.author": "Kristina",
    "foot.note": "Formora no está afiliada a Novo Nordisk, Eli Lilly ni a ningún otro fabricante, ni cuenta con su respaldo.",

    "url.privacy": "https://krispo95.github.io/formora-legal/privacy.es.html",
    "url.terms": "https://krispo95.github.io/formora-legal/terms.es.html",
  },
};

const LANG_LABEL = { en: "EN", ru: "RU", es: "ES" };
const FALLBACK = "en";
const STORAGE_KEY = "formora-site-lang";

/* ═════════════════════════ 2. App Store link ══════════════════════ */

const APP_ID = "6781046163";
/* The provider token of the App Store Connect account, and a campaign
   token so this page shows up in App Analytics separately from the bio
   link page. Apple truncates `ct` at 40 characters. */
const PROVIDER_TOKEN = "129030541";

/* Parameters worth carrying through to the store link. Instagram adds
   fbclid on its own; the rest is whatever the bio link was built with.
   Anything else in the query string is ignored rather than trusted. */
const PASS_THROUGH = /^(utm_(source|medium|campaign|content|term|id)|fbclid|igshid|gclid|ttclid|msclkid|twclid|yclid)$/i;

function incomingParams() {
  try {
    return new URLSearchParams(location.search);
  } catch (e) {
    return new URLSearchParams();
  }
}

/* A campaign token built from where the visit came from: site_ig_bio for
   the Instagram bio, site_direct for someone who typed the address. Only
   lowercase letters, digits and underscores survive — Apple's own rule. */
function campaignToken(params, lang) {
  const parts = ["site", params.get("utm_source"), params.get("utm_content"), lang];
  const token = parts
    .filter(Boolean)
    .join("_")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return (token || "site_direct").slice(0, 40);
}

function storeUrl(lang) {
  const params = incomingParams();
  const url = new URL("https://apps.apple.com/app/id" + APP_ID);
  url.searchParams.set("pt", PROVIDER_TOKEN);
  url.searchParams.set("ct", campaignToken(params, lang));
  url.searchParams.set("mt", "8");

  /* Carry the campaign parameters forward so a click can still be tied
     back to the post it came from. Apple ignores what it doesn't know;
     values are capped so a mangled query can't build a silly URL. */
  for (const [key, value] of params) {
    if (!PASS_THROUGH.test(key)) continue;
    if (!value) continue;
    url.searchParams.set(key.toLowerCase(), value.slice(0, 120));
  }
  return url.toString();
}

/* ═══════════════════════════ 3. language ══════════════════════════ */

function langFromUrl() {
  const raw = incomingParams().get("lang");
  if (!raw) return null;
  const lang = raw.trim().toLowerCase().slice(0, 2);
  return STRINGS[lang] ? lang : null;
}

function pickLang() {
  const fromUrl = langFromUrl();
  if (fromUrl) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && STRINGS[saved]) return saved;
  } catch (e) { /* private mode — fall through to the browser's guess */ }
  const browser = (navigator.language || FALLBACK).toLowerCase().slice(0, 2);
  return STRINGS[browser] ? browser : FALLBACK;
}

function applyLang(lang) {
  const dict = STRINGS[lang] || STRINGS[FALLBACK];

  document.documentElement.lang = dict["doc.lang"] || lang;
  document.title = dict["doc.title"];

  for (const el of document.querySelectorAll("[data-i18n]")) {
    const value = dict[el.dataset.i18n];
    if (value != null) el.textContent = value;
  }

  /* Alt text is read aloud, so it is translated like anything else. */
  for (const el of document.querySelectorAll("[data-i18n-alt]")) {
    const value = dict[el.dataset.i18nAlt];
    if (value != null) el.setAttribute("alt", value);
  }

  for (const el of document.querySelectorAll("[data-i18n-label]")) {
    const value = dict[el.dataset.i18nLabel];
    if (value != null) el.setAttribute("aria-label", value);
  }

  /* The developer's own page speaks the same three languages. */
  for (const el of document.querySelectorAll("[data-about]")) {
    el.setAttribute("href", "https://krispo95.github.io/?lang=" + lang);
  }

  /* The tape readout is a number on the page, so it takes the decimal
     comma in Russian and Spanish like the copy around it. */
  if (counter) counter.textContent = formatTape(parseFloat(counter.dataset.countTo));

  const description = document.querySelector('meta[name="description"]');
  if (description && dict["doc.description"]) {
    description.setAttribute("content", dict["doc.description"]);
  }

  /* The screenshots follow the language: a Russian visitor should see a
     Russian app. Every set is the same shape, so the swap cannot move
     the layout. */
  for (const img of document.querySelectorAll("[data-shot]")) {
    const src = "assets/screen-" + img.dataset.shot + "." + lang + ".webp";
    if (!img.getAttribute("src").endsWith(src)) img.setAttribute("src", src);
  }

  const legal = { "foot.privacy": "url.privacy", "foot.terms": "url.terms" };
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = legal[el.dataset.i18n];
    if (key && dict[key]) el.setAttribute("href", dict[key]);
  }

  for (const el of document.querySelectorAll("[data-store]")) {
    el.setAttribute("href", storeUrl(lang));
  }

  for (const btn of document.querySelectorAll(".lang__btn")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
  }

  try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* nothing to do */ }
}

function buildLangSwitch() {
  const langs = Object.keys(STRINGS);
  const nav = document.querySelector("[data-lang-switch]");
  if (!nav || langs.length < 2) return;   /* one language: no switch */

  nav.hidden = false;
  nav.innerHTML = "";
  for (const lang of langs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang__btn";
    btn.dataset.lang = lang;
    btn.textContent = LANG_LABEL[lang] || lang.toUpperCase();
    btn.addEventListener("click", () => {
      applyLang(lang);
      /* Keep the address bar honest, so a copied link carries what is on
         screen — and leave every other parameter alone. */
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", lang);
        history.replaceState(null, "", url);
      } catch (e) { /* nothing to do */ }
    });
    nav.appendChild(btn);
  }
}

const counter = document.querySelector("[data-count-to]");

function formatTape(value) {
  const text = value.toFixed(1);
  return document.documentElement.lang === "en" ? text : text.replace(".", ",");
}

buildLangSwitch();
applyLang(pickLang());

/* ═══════════════════════════ 4. motion ════════════════════════════ */

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── sections arriving ─────────────────────────────────────────── */

if ("IntersectionObserver" in window && !reduced) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      seen.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  /* Siblings arrive one after another rather than all at once. */
  const groups = new Map();
  for (const el of document.querySelectorAll(".reveal")) {
    const parent = el.parentElement;
    const index = groups.get(parent) || 0;
    groups.set(parent, index + 1);
    if (index) el.style.setProperty("--delay", Math.min(index, 4) * 70 + "ms");
    seen.observe(el);
  }
} else {
  for (const el of document.querySelectorAll(".reveal")) el.classList.add("is-in");
}

/* ── the thumb's call to action ────────────────────────────────── */

const dock = document.querySelector("[data-dock]");
const sentinel = document.querySelector(".hero__sentinel");
const closing = document.querySelector(".final");

if (dock && sentinel && "IntersectionObserver" in window) {
  dock.hidden = false;

  /* Two conditions, one class: the dock comes up once the hero's own
     button has gone past, and ducks again when the closing one is on
     screen — the page should never show the same button twice. */
  let past = false, atEnd = false;
  const sync = () => dock.classList.toggle("is-up", past && !atEnd);

  new IntersectionObserver(([entry]) => {
    past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    sync();
  }, { threshold: 0 }).observe(sentinel);

  if (closing) {
    new IntersectionObserver(([entry]) => {
      atEnd = entry.isIntersecting;
      sync();
    }, { threshold: 0.25 }).observe(closing);
  }
}

/* ── the phones leaning as they pass ───────────────────────────── */
/* One rAF loop for the whole page: a passive scroll listener only ever
   raises a flag, and the work happens once per frame, writing a custom
   property that the stylesheet turns into a transform. Nothing here
   reads layout after writing it, so the scroll never stutters. */

const phones = Array.from(document.querySelectorAll("[data-tilt]"));
const header = document.querySelector(".top");
let ticking = false;

function frame() {
  ticking = false;
  const h = window.innerHeight;

  if (header) header.classList.toggle("is-stuck", window.scrollY > 8);

  if (reduced) return;
  for (const phone of phones) {
    const box = phone.getBoundingClientRect();
    if (box.bottom < -200 || box.top > h + 200) continue;
    /* −1 when the element is entering from the bottom, +1 on its way out. */
    const centre = box.top + box.height / 2;
    const p = Math.max(-1, Math.min(1, (h / 2 - centre) / (h / 2 + box.height / 2)));
    phone.style.setProperty("--p", p.toFixed(3));
  }
}

function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(frame);
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll, { passive: true });
frame();

/* ── the measurement settling ──────────────────────────────────── */

if (counter) {
  const from = parseFloat(counter.dataset.countFrom);
  const to = parseFloat(counter.dataset.countTo);
  const strip = document.querySelector(".tape__strip");

  const run = () => {
    if (reduced) { counter.textContent = formatTape(to); return; }
    const started = performance.now();
    const span = 1400;
    counter.textContent = formatTape(from);

    const step = (now) => {
      const t = Math.min(1, (now - started) / span);
      const eased = 1 - Math.pow(1 - t, 3);
      counter.textContent = formatTape(from + (to - from) * eased);
      if (strip) strip.style.setProperty("--tape", eased.toFixed(3));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      run();
    }, { threshold: 0.4 });
    watch.observe(counter.closest(".tape") || counter);
  } else {
    run();
  }
}
