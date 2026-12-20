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
    "doc.title": "Formora — the scale is a poor narrator",
    "doc.lang": "en",
    "doc.description": "Formora keeps your weight, your measurements and your progress photos together, and shows what is behind the number: the phase of your cycle, the dose you were on, the waist that moved while the scale stood still. iPhone, no account.",

    "alt.home": "The Formora home screen: today's weight, a streak, a goal ring and a card headed \u201cFormora noticed\u201d.",
    "alt.cycle": "A weight chart with the cycle phases drawn underneath it as coloured bands.",
    "alt.measure": "The new-record form, with the left and right biceps on separate rows.",
    "alt.photo": "The camera with the previous photo showing faintly over the live view, so the pose can be matched.",
    "alt.meds": "The medication screen: a curve of how much is still working, the current dose and the weight since the first dose.",
    "alt.dark": "Formora in dark mode, showing the medication screen.",

    "cta.short": "App Store",
    "cta.pre": "Download on the",
    "cta.store": "App Store",

    "hero.eyebrow": "Body tracking for iPhone",
    "hero.title": "The scale is a poor narrator.",
    "hero.lead": "Formora keeps your weight, your measurements and your photos together — and puts the reason next to the number: the phase of your cycle, the dose you were on, the waist that moved while the scale stood still.",
    "hero.fineprint": "iPhone, iOS 17 and up · Free to start · No account",

    "cycle.eyebrow": "Your cycle, on every chart",
    "cycle.title": "Before your period the weight goes up. Most of that is water.",
    "cycle.body": "Formora draws your cycle phases straight onto the charts, so a jump has its reason beside it instead of ruining your week. It also points out the phase where two weigh-ins compare fairly. Phases come from Apple Health, or you mark day one yourself.",
    "cycle.aside": "Only the period days are taken as fact. The rest is an estimate from your average cycle length — and the app says so, in those words.",

    "measure.eyebrow": "Measurements",
    "measure.title": "Left and right are kept apart.",
    "measure.body": "Biceps, forearms, thighs and calves are separate metrics, not an average. Neck, shoulders, chest, waist, abdomen and hips are there too, and anything else you want to follow you can add with its own icon and colour.",
    "measure.aside": "The value is set on a ruler with a tick every millimetre of tape — wide enough that 88.0 is somewhere your finger can actually land. Impossible numbers and suspicious jumps are caught on save.",

    "tape.eyebrow": "How to hold the tape",
    "tape.title": "Taken the same way twice, a tape beats a scale.",
    "tape.caption": "waist · six months apart",
    "tape.where.label": "Where",
    "tape.where": "The tape goes around the narrowest part of your waist, usually just above the belly button.",
    "tape.how.label": "How",
    "tape.how": "Stand straight and breathe out gently. The tape lies flat against the skin without digging in.",
    "tape.avoid.label": "Not that",
    "tape.avoid": "Don't suck your stomach in, and don't measure right after a meal.",
    "tape.aside": "Every measurement in the app carries these three lines and a silhouette showing where the tape sits. Repeating a measurement the same way matters more than getting it exactly right.",

    "notice.eyebrow": "What it notices",
    "notice.title": "Statistics on your own records — not a motivational quote.",
    "notice.body": "Formora runs the numbers and tells you what came out: whether the weight is holding while the waist drops, whether this is a plateau or just your usual range, whether the pace has slowed, how far the goal is on the current trend. Every observation says how many records it was built from, so you can disagree with it.",
    "notice.card.title": "Formora noticed",
    "notice.card1": "Weight is holding still while the waist has come down",
    "notice.card1.evidence": "Based on 23 records over the last 12 weeks.",
    "notice.card2": "Your weight has held for a month. That's a plateau, not the usual range",
    "notice.card2.evidence": "Based on 18 records over the last 8 weeks.",
    "notice.card3": "The lowest number in three months. A good day",
    "notice.card3.evidence": "Based on 41 records over the last 13 weeks.",

    "photo.eyebrow": "Progress photos",
    "photo.title": "Your last shot sits over the camera, so the new one lines up.",
    "photo.body": "A grid, a level and a timer set to 3, 5 or 10 seconds — enough to take the photo without asking anyone for help. Import a batch from your library and Formora sorts the shots into front, side and back. Any two compare with a slider.",
    "photo.aside": "Before you share one, faces are pixelated rather than blurred — a blur can be partly undone.",

    "meds.eyebrow": "If you're on a GLP-1",
    "meds.title": "The dose you were on, under the weight you had.",
    "meds.body": "Log your doses and Formora shows how much is still working today — a curve built from the half-life in the prescribing information, with your next dose marked on the same chart. The dose runs as a band under your weight, so you can see which dose moved what.",
    "meds.aside": "Semaglutide, tirzepatide, liraglutide and dulaglutide, injections and tablets. The dose log itself is free — it's a medical record, not a hostage.",

    "privacy.eyebrow": "Where it all lives",
    "privacy.title": "On your phone. In your iCloud. Nowhere else.",
    "privacy.body": "There is no account to make. Your measurements, your cycle and your doses never touch a server of ours. Everything is encrypted on the phone and goes to your own iCloud with a key we never see; a new phone restores in one tap, and two iPhones stay in sync.",
    "privacy.aside": "A week of daily backups and a month of weekly ones are kept alongside, listed by date — so a mistake you notice on Thursday isn't already in the only copy. Analytics stay off until you turn them on.",

    "faq.title": "Before you download",
    "faq.q1": "Is it free?",
    "faq.a1": "Free gives you 5 measurements, 90 days of history, photos, charts and cycle phases. Pro opens your whole history, unlimited measurements and photos, body fat and the advanced metrics, correlations, the cycle breakdown and CSV and PDF export. There is no paywall before your first measurement.",
    "faq.q2": "Do I have to track my cycle?",
    "faq.a2": "No. Say no in onboarding and the app never brings it up again. Everything else works the same, which is why it also works for men.",
    "faq.q3": "What happens to my data?",
    "faq.a3": "It stays on your iPhone, and in your own iCloud if you switch backup on, encrypted with a key we don't have. No account, no server of ours. You can export everything as CSV or a PDF, or wipe it all, whenever you like.",
    "faq.q4": "What if I measure badly?",
    "faq.a4": "Then measure badly the same way every time. Repeating a measurement the same way matters more than getting it exactly right — the app only ever compares you with you. Every metric carries three lines on where the tape goes, and obviously impossible values get caught on save.",
    "faq.q5": "Is there an Android version?",
    "faq.a5": "No — iPhone only, iOS 17 and up. The cycle layer, the widgets and Apple Health are what the app is built on, and a half version of that is not worth shipping.",
    "faq.q6": "Is any of this medical advice?",
    "faq.a6": "No. The “estimated amount working” curve comes from the published half-life and does not show the level of a drug in your blood. Talk to your doctor about your dose and your schedule. Where the app states a health fact — a BMI band, a waist-to-hip threshold — it names the publisher and links the document.",

    "final.title": "Made by one person, who answers the support mail herself.",
    "final.body": "If something is broken, you're writing to the person who broke it.",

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
    "doc.title": "Formora — весы плохо рассказывают",
    "doc.lang": "ru",
    "doc.description": "Formora держит рядом вес, замеры и фото прогресса и показывает, что стоит за цифрой: фазу цикла, дозу, на которой ты была, талию, которая ушла, пока вес стоял. iPhone, без аккаунта.",

    "alt.home": "Главный экран Formora: вес за сегодня, стрик, кольцо прогресса к цели и карточка «Formora заметила».",
    "alt.cycle": "График веса, под которым фазы цикла нарисованы цветными полосами.",
    "alt.measure": "Форма новой записи: левый и правый бицепс отдельными строками.",
    "alt.photo": "Камера, поверх которой полупрозрачно лежит прошлый снимок, чтобы повторить позу.",
    "alt.meds": "Экран препарата: кривая действующего количества, текущая доза и вес с начала приёма.",
    "alt.dark": "Formora в тёмной теме, экран препарата.",

    "cta.short": "App Store",
    "cta.pre": "Загрузить в",
    "cta.store": "App Store",

    "hero.eyebrow": "Замеры тела для iPhone",
    "hero.title": "Весы плохо рассказывают.",
    "hero.lead": "Formora держит рядом вес, замеры и фото — и ставит причину рядом с цифрой: фазу цикла, дозу, на которой ты была, талию, которая ушла, пока вес стоял.",
    "hero.fineprint": "iPhone, iOS 17+ · Бесплатно · Без аккаунта",

    "cycle.eyebrow": "Цикл — на каждом графике",
    "cycle.title": "Перед месячными вес растёт. Чаще всего это вода.",
    "cycle.body": "Formora рисует фазы цикла прямо на графиках, поэтому рядом со скачком видно его причину, а не испорченную неделю. И подсказывает фазу, в которой два взвешивания сравниваются честнее всего. Фазы подтянутся из Apple Health или ты отметишь первый день сама.",
    "cycle.aside": "Фактом считаются только дни месячных. Остальное — оценка по средней длине цикла, и приложение говорит об этом теми же словами.",

    "measure.eyebrow": "Замеры",
    "measure.title": "Лево и право — отдельно.",
    "measure.body": "Бицепсы, предплечья, бёдра и икры считаются по отдельности, а не усредняются. Кроме них — шея, плечи, грудь, талия, живот и ягодицы, а любой свой замер можно добавить со своей иконкой и цветом.",
    "measure.aside": "Значение выбирается на линейке с делением в миллиметр ленты — настолько широким, что в 88,0 можно попасть пальцем, а не подкрадываться к нему. Невозможные цифры и подозрительные скачки ловятся на сохранении.",

    "tape.eyebrow": "Как держать ленту",
    "tape.title": "Снятая дважды одинаково, лента честнее весов.",
    "tape.caption": "талия · полгода разницы",
    "tape.where.label": "Где",
    "tape.where": "Лента идёт по самому узкому месту талии, обычно чуть выше пупка.",
    "tape.how.label": "Как",
    "tape.how": "Встань прямо и спокойно выдохни. Лента лежит ровно и касается кожи, но не врезается.",
    "tape.avoid.label": "А так — нет",
    "tape.avoid": "Не втягивай живот и не меряй сразу после еды.",
    "tape.aside": "У каждого замера в приложении есть эти три строки и силуэт с лентой на нужном уровне. Повторяемость замера важнее его абсолютной точности.",

    "notice.eyebrow": "Что замечает",
    "notice.title": "Статистика по твоим записям, а не мотивационная фраза.",
    "notice.body": "Formora считает по твоим записям и рассказывает, что получилось: стоит ли вес, пока талия уходит, плато это или обычный разброс, замедлился ли темп, сколько осталось до цели по текущему тренду. У каждого наблюдения видно, на скольких записях оно построено, — чтобы с ним можно было не согласиться.",
    "notice.card.title": "Formora заметила",
    "notice.card1": "Вес стоит на месте, а талия уменьшилась",
    "notice.card1.evidence": "Основано на 23 записях за последние 12 нед.",
    "notice.card2": "Вес стоит месяц. Это плато, не разброс",
    "notice.card2.evidence": "Основано на 18 записях за последние 8 нед.",
    "notice.card3": "Самая низкая цифра за три месяца. Хороший день",
    "notice.card3.evidence": "Основано на 41 записи за последние 13 нед.",

    "photo.eyebrow": "Фото прогресса",
    "photo.title": "Прошлый кадр лежит поверх камеры, чтобы новый с ним совпал.",
    "photo.body": "Сетка, уровень и таймер на 3, 5 или 10 секунд — чтобы снять без помощника. Если импортировать пачку из галереи, Formora разложит кадры на фас, профиль и спину. Любые два сравниваются слайдером.",
    "photo.aside": "Перед тем как поделиться, лицо пикселизуется, а не размывается: блюр можно частично обратить.",

    "meds.eyebrow": "Если ты на GLP-1",
    "meds.title": "Доза, на которой ты была, под весом, который был.",
    "meds.body": "Отмечай приёмы, и Formora покажет, сколько препарата работает сегодня: кривая построена по периоду полувыведения из инструкции, следующий приём отмечен на том же графике. Дозировка идёт полосой под весом, поэтому видно, на какой дозе как шёл вес.",
    "meds.aside": "Семаглутид, тирзепатид, лираглутид и дулаглутид, в уколах и в таблетках. Сам журнал доз бесплатный — это медицинская запись, её не держат в заложниках.",

    "privacy.eyebrow": "Где всё это живёт",
    "privacy.title": "На твоём телефоне. В твоём iCloud. Больше нигде.",
    "privacy.body": "Аккаунт заводить не нужно. Ни замеры, ни цикл, ни приёмы не лежат на наших серверах. Всё шифруется на телефоне и уходит в твой собственный iCloud ключом, которого мы не видим; новый телефон восстанавливается одним касанием, два айфона держатся в синхроне вместе с правками и удалениями.",
    "privacy.aside": "Рядом хранится неделя ежедневных копий и месяц еженедельных, перечисленных по дате, — чтобы ошибка, замеченная в четверг, не оказалась уже в единственной копии. Аналитика выключена, пока ты сама её не включишь.",

    "faq.title": "Перед тем как скачать",
    "faq.q1": "Это бесплатно?",
    "faq.a1": "Бесплатно доступны 5 замеров, 90 дней истории, фото, графики и фазы цикла. В Pro открываются вся история, безлимит замеров и фото, процент жира и продвинутые метрики, корреляции, разбор по циклу и экспорт в CSV и PDF. Пейволла до первого замера нет.",
    "faq.q2": "Обязательно ли вести цикл?",
    "faq.a2": "Нет. Откажись в онбординге — и приложение больше об этом не заговорит. Всё остальное работает так же, поэтому оно подходит и мужчинам.",
    "faq.q3": "Что будет с моими данными?",
    "faq.a3": "Они останутся на айфоне, а если включить копии — в твоём iCloud, зашифрованные ключом, которого у нас нет. Ни аккаунта, ни наших серверов. Всё можно выгрузить в CSV или PDF или стереть целиком, когда захочешь.",
    "faq.q4": "А если я меряю неправильно?",
    "faq.a4": "Тогда меряй неправильно одинаково. Повторяемость важнее абсолютной точности: приложение сравнивает тебя только с тобой. У каждой метрики есть три строки о том, где идёт лента, а явно невозможные значения ловятся на сохранении.",
    "faq.q5": "Есть версия для Android?",
    "faq.a5": "Нет, только iPhone, iOS 17 и новее. Слой цикла, виджеты и Apple Health — то, на чём приложение построено, а выпускать половину этого не стоит.",
    "faq.q6": "Это медицинские советы?",
    "faq.a6": "Нет. Кривая «оценка действующего количества» построена по опубликованному периоду полувыведения и не показывает уровень препарата в крови. Дозировку и схему приёма обсуждай с врачом. Там, где приложение утверждает что-то о здоровье — границу ИМТ, порог талия/бёдра, — оно называет публикатора и даёт ссылку на документ.",

    "final.title": "Сделано одним человеком, который сам отвечает в поддержке.",
    "final.body": "Если что-то сломалось — ты пишешь прямо тому, кто это сломал.",

    "foot.privacy": "Конфиденциальность",
    "foot.terms": "Условия",
    "nav.tools": "Инструменты",
    "nav.guides": "Статьи",
    "foot.tools": "Бесплатные инструменты (на англ.)",
    "foot.guides": "Статьи (на англ.)",
    "foot.support": "Поддержка",
    "foot.author": "Кристина",
    "foot.note": "Formora не связана с Novo Nordisk, Eli Lilly и другими производителями и не одобрена ими.",

    "url.privacy": "https://krispo95.github.io/formora-legal/privacy.ru.html",
    "url.terms": "https://krispo95.github.io/formora-legal/terms.ru.html",
  },

  es: {
    "doc.title": "Formora — la báscula cuenta mal la historia",
    "doc.lang": "es",
    "doc.description": "Formora reúne tu peso, tus medidas y tus fotos de progreso y te muestra qué hay detrás del número: la fase de tu ciclo, la dosis que llevabas, la cintura que bajó mientras el peso no se movía. iPhone, sin cuenta.",

    "alt.home": "La pantalla de inicio de Formora: el peso de hoy, la racha, el anillo del objetivo y una tarjeta «Lo que ha notado Formora».",
    "alt.cycle": "Un gráfico de peso con las fases del ciclo dibujadas debajo como bandas de color.",
    "alt.measure": "El formulario de nuevo registro, con el bíceps izquierdo y el derecho en filas distintas.",
    "alt.photo": "La cámara con la foto anterior difuminada encima de la vista en directo, para repetir la postura.",
    "alt.meds": "La pantalla de medicación: la curva de cuánto sigue actuando, la dosis actual y el peso desde la primera dosis.",
    "alt.dark": "Formora en modo oscuro, en la pantalla de medicación.",

    "cta.short": "App Store",
    "cta.pre": "Descárgala en el",
    "cta.store": "App Store",

    "hero.eyebrow": "Medidas corporales para iPhone",
    "hero.title": "La báscula cuenta mal la historia.",
    "hero.lead": "Formora reúne tu peso, tus medidas y tus fotos, y pone el motivo al lado del número: la fase de tu ciclo, la dosis que llevabas, la cintura que bajó mientras el peso no se movía.",
    "hero.fineprint": "iPhone, iOS 17+ · Gratis para empezar · Sin cuenta",

    "cycle.eyebrow": "Tu ciclo, en cada gráfico",
    "cycle.title": "El peso sube antes de la regla. Casi todo eso es agua.",
    "cycle.body": "Formora dibuja las fases de tu ciclo sobre los gráficos, así que un salto tiene su motivo al lado en vez de arruinarte la semana. Y te señala la fase en la que dos pesadas se comparan mejor. Las fases vienen de Apple Salud o las apuntas tú a mano.",
    "cycle.aside": "Solo los días de regla se toman como un hecho. El resto es una estimación a partir de tu ciclo medio, y la app lo dice con esas mismas palabras.",

    "measure.eyebrow": "Medidas",
    "measure.title": "La izquierda y la derecha van por separado.",
    "measure.body": "Bíceps, antebrazos, muslos y gemelos son medidas distintas, no un promedio. También están cuello, hombros, pecho, cintura, abdomen y cadera, y puedes añadir cualquier medida tuya con su icono y su color.",
    "measure.aside": "El valor se elige en una regla con una marca por cada milímetro de cinta, lo bastante ancha como para que el dedo acierte en 88,0 a la primera. Los números imposibles y los saltos raros se detectan al guardar.",

    "tape.eyebrow": "Cómo sostener la cinta",
    "tape.title": "Tomada dos veces igual, la cinta gana a la báscula.",
    "tape.caption": "cintura · seis meses de diferencia",
    "tape.where.label": "Dónde",
    "tape.where": "La cinta va por la parte más estrecha de la cintura, normalmente un poco por encima del ombligo.",
    "tape.how.label": "Cómo",
    "tape.how": "Ponte de pie y suelta el aire con calma. La cinta queda plana sobre la piel, sin clavarse.",
    "tape.avoid.label": "Así no",
    "tape.avoid": "No metas la barriga ni midas justo después de comer.",
    "tape.aside": "Cada medida de la app lleva estas tres líneas y una silueta que enseña por dónde pasa la cinta. Repetir la medida igual importa más que clavarla.",

    "notice.eyebrow": "Lo que se da cuenta",
    "notice.title": "Estadística sobre tus registros, no una frase motivacional.",
    "notice.body": "Formora hace los cálculos con tus registros y te cuenta qué salió: si el peso se mantiene mientras la cintura baja, si esto es un estancamiento o tu variación de siempre, si el ritmo se ha frenado, a qué distancia está el objetivo según tu tendencia actual. Cada observación dice con cuántos registros se hizo, para que puedas no estar de acuerdo.",
    "notice.card.title": "Lo que ha notado Formora",
    "notice.card1": "El peso no se mueve y la cintura ha bajado",
    "notice.card1.evidence": "Basado en 23 registros de las últimas 12 semanas.",
    "notice.card2": "Tu peso se mantiene desde hace un mes. Es un estancamiento, no es el rango habitual",
    "notice.card2.evidence": "Basado en 18 registros de las últimas 8 semanas.",
    "notice.card3": "El número más bajo en tres meses. Un buen día",
    "notice.card3.evidence": "Basado en 41 registros de las últimas 13 semanas.",

    "photo.eyebrow": "Fotos de progreso",
    "photo.title": "Tu última foto queda sobre la cámara para que la nueva encaje.",
    "photo.body": "Cuadrícula, nivel y temporizador de 3, 5 o 10 segundos: suficiente para hacerte la foto sin pedir ayuda a nadie. Si importas un lote de tu galería, Formora reparte las tomas en frente, perfil y espalda. Dos cualesquiera se comparan con un deslizador.",
    "photo.aside": "Antes de compartir, la cara se pixela en vez de difuminarse: un desenfoque se puede deshacer en parte.",

    "meds.eyebrow": "Si estás con un GLP-1",
    "meds.title": "La dosis que llevabas, debajo del peso que tenías.",
    "meds.body": "Apunta tus dosis y Formora te muestra cuánto sigue actuando hoy: la curva se construye con la vida media del prospecto y la próxima dosis queda marcada en el mismo gráfico. La dosis aparece como una banda bajo tu peso, así que se ve con qué dosis se movió qué.",
    "meds.aside": "Semaglutida, tirzepatida, liraglutida y dulaglutida, en inyección y en pastilla. El registro de dosis es gratis: es una historia médica, no un rehén.",

    "privacy.eyebrow": "Dónde vive todo esto",
    "privacy.title": "En tu teléfono. En tu iCloud. En ningún sitio más.",
    "privacy.body": "No hace falta crear cuenta. Ni tus medidas ni tu ciclo ni tus dosis pasan por un servidor nuestro. Todo se cifra en el teléfono y va a tu propio iCloud con una clave que nunca vemos; un móvil nuevo se restaura con un toque y dos iPhones se mantienen al día, ediciones y borrados incluidos.",
    "privacy.aside": "Al lado se guardan una semana de copias diarias y un mes de semanales, listadas por fecha, para que un error que descubres el jueves no esté ya en la única copia. La analítica está apagada hasta que tú la enciendas.",

    "faq.title": "Antes de descargarla",
    "faq.q1": "¿Es gratis?",
    "faq.a1": "Gratis tienes 5 medidas, 90 días de historial, fotos, gráficos y fases del ciclo. Pro abre todo tu historial, medidas y fotos sin límite, grasa corporal y las métricas avanzadas, correlaciones, el análisis del ciclo y la exportación a CSV y PDF. No hay muro de pago antes de tu primera medida.",
    "faq.q2": "¿Tengo que llevar el ciclo?",
    "faq.a2": "No. Di que no en la configuración inicial y la app no vuelve a sacar el tema. Todo lo demás funciona igual, y por eso también sirve para hombres.",
    "faq.q3": "¿Qué pasa con mis datos?",
    "faq.a3": "Se quedan en tu iPhone y, si activas las copias, en tu propio iCloud, cifrados con una clave que no tenemos. Sin cuenta y sin servidores nuestros. Puedes exportarlo todo en CSV o PDF, o borrarlo entero, cuando quieras.",
    "faq.q4": "¿Y si mido mal?",
    "faq.a4": "Entonces mide mal siempre igual. Repetir la medida de la misma manera importa más que clavarla: la app solo te compara contigo. Cada medida lleva tres líneas sobre por dónde pasa la cinta, y los valores imposibles se detectan al guardar.",
    "faq.q5": "¿Hay versión para Android?",
    "faq.a5": "No, solo iPhone, iOS 17 o posterior. La capa del ciclo, los widgets y Apple Salud son la base de la app, y no merece la pena publicar media versión de eso.",
    "faq.q6": "¿Esto es consejo médico?",
    "faq.a6": "No. La curva «cantidad estimada en acción» se construye con la vida media publicada y no muestra el nivel del fármaco en sangre. Consulta con tu médico la dosis y la pauta. Donde la app afirma algo sobre salud —un rango de IMC, un umbral de cintura-cadera— nombra a quien lo publicó y enlaza el documento.",

    "final.title": "Hecha por una sola persona, que contesta ella misma los correos de soporte.",
    "final.body": "Si algo está roto, le escribes directamente a quien lo rompió.",

    "foot.privacy": "Privacidad",
    "foot.terms": "Términos",
    "nav.tools": "Herramientas",
    "nav.guides": "Guías",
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

const counter = document.querySelector("[data-count-to]");

if (counter) {
  const from = parseFloat(counter.dataset.countFrom);
  const to = parseFloat(counter.dataset.countTo);
  const strip = document.querySelector(".tape__strip");

  const run = () => {
    if (reduced) { counter.textContent = to.toFixed(1); return; }
    const started = performance.now();
    const span = 1400;
    counter.textContent = from.toFixed(1);

    const step = (now) => {
      const t = Math.min(1, (now - started) / span);
      const eased = 1 - Math.pow(1 - t, 3);
      counter.textContent = (from + (to - from) * eased).toFixed(1);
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
