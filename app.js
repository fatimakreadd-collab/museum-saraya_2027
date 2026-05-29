// ═══════════════════════════════════════════════════════════════
//  منطق التطبيق
// ═══════════════════════════════════════════════════════════════

// الحالة الحالية للتطبيق
const state = {
    currentView: 'home',
    selectedFloor: 1,
    previousView: 'home',
    filteredExhibits: ITEMS,
};

// ───────────────────────────────────────────────────────────────
//  تطبيع النص العربي
// ───────────────────────────────────────────────────────────────
function normalizeArabic(text) {
    if (!text) return '';
    text = text.toLowerCase();
    text = text.replace(/[\u064B-\u065F\u0670]/g, ''); // تشكيل
    text = text.replace(/[إأآا]/g, 'ا');
    text = text.replace(/[ىي]/g, 'ي');
    text = text.replace(/ة/g, 'ه');
    // إزالة علامات الترقيم العربية والإنجليزية فقط (دون حذف الأحرف العربية)
    text = text.replace(/[.,!?;:؟،؛()\[\]{}'"«»\-_،۔/\\|*&^%$#@~`+=<>]/g, ' ');
    text = text.replace(/\s+/g, ' ').trim();
    return text;
}

// ───────────────────────────────────────────────────────────────
//  البحث الذكي عن العناصر
// ───────────────────────────────────────────────────────────────
function searchItems(query, items = ITEMS, topN = 10) {
    const qn = normalizeArabic(query);
    const qw = qn.split(' ').filter(w => w.length > 1);
    if (qw.length === 0) return [];

    const scored = [];
    for (const item of items) {
        let score = 0;
        const nameN = normalizeArabic(item.name);
        const descN = normalizeArabic(item.description);
        const sectN = normalizeArabic(item.section);
        const hallN = normalizeArabic(item.hall);
        const floorN = normalizeArabic(item.floor);
        const kwN = (item.keywords || []).map(k => normalizeArabic(k)).join(' ');

        for (const w of qw) {
            if (nameN.includes(w)) score += 10;
            if (kwN.includes(w)) score += 6;
            if (sectN.includes(w)) score += 4;
            if (hallN.includes(w)) score += 4;
            if (floorN.includes(w)) score += 3;
            if (descN.includes(w)) score += 2;
        }
        if (score > 0) scored.push({ score, item });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topN).map(s => s.item);
}

// ───────────────────────────────────────────────────────────────
//  أيقونة حسب نوع القطعة
// ───────────────────────────────────────────────────────────────
function getTypeIcon(type) {
    const icons = {
        'قسم': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V8l9-5 9 5v13"/></svg>',
        'تحفة': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 21h8M12 17v4M7 4h10l1 13H6L7 4zM9 4a3 3 0 016 0"/></svg>',
        'ركن تفاعلي': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1v-6h3z"/></svg>',
        'مجسم تراثي': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M9 22V12h6v10"/></svg>',
        'مرفق': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    };
    return icons[type] || icons['تحفة'];
}

// ───────────────────────────────────────────────────────────────
//  بناء بطاقة قطعة
// ───────────────────────────────────────────────────────────────
function buildExhibitCard(item) {
    const imgSection = item.image
        ? `<img src="${item.image}" alt="${item.name}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'exhibit-card-placeholder\\'>${getTypeIcon(item.type).replace(/'/g, '&#39;')}</div>'">`
        : `<div class="exhibit-card-placeholder">${getTypeIcon(item.type)}</div>`;

    return `
        <div class="exhibit-card" onclick="showDetail(${item.id})">
            <div class="exhibit-card-image">
                ${imgSection}
                <div class="exhibit-card-badge">${item.type}</div>
            </div>
            <div class="exhibit-card-content">
                <h3 class="exhibit-card-name">${item.name}</h3>
                <div class="exhibit-card-meta">
                    <span class="meta-chip">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V8l9-5 9 5v13"/></svg>
                        الطابق ${item.floor}
                    </span>
                    ${item.hall ? `<span class="meta-chip">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/></svg>
                        ${item.hall}
                    </span>` : ''}
                </div>
                <p class="exhibit-card-desc">${item.description || ''}</p>
                <div class="exhibit-card-cta">
                    عرض التفاصيل
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                </div>
            </div>
        </div>
    `;
}

// ───────────────────────────────────────────────────────────────
//  ملء الرئيسية - القطع المميزة
// ───────────────────────────────────────────────────────────────
function renderFeatured() {
    const featured = ITEMS.filter(i => i.featured);
    document.getElementById('featuredGrid').innerHTML = featured.map(buildExhibitCard).join('');

    // ضبط الإحصائيات
    const artifacts = ITEMS.filter(i => i.type === 'تحفة').length;
    const sections = ITEMS.filter(i => i.type === 'قسم').length;
    document.getElementById('stat-artifacts').textContent = artifacts;
    document.getElementById('stat-sections').textContent = sections;
}

// ───────────────────────────────────────────────────────────────
//  تنقل بين الـ views
// ───────────────────────────────────────────────────────────────
function navigate(view) {
    if (view !== 'detail') state.previousView = state.currentView;
    state.currentView = view;

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${view}`)?.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector(`.nav-item[data-view="${view}"]`)?.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // محتوى خاص بكل صفحة
    if (view === 'floors') renderFloor(state.selectedFloor);
    if (view === 'exhibits') renderExhibits();
}

function goBack() {
    navigate(state.previousView);
}

// ───────────────────────────────────────────────────────────────
//  عرض طابق
// ───────────────────────────────────────────────────────────────
function selectFloor(floorNum) {
    state.selectedFloor = floorNum;
    document.querySelectorAll('.floor-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.floor-btn[data-floor="${floorNum}"]`)?.classList.add('active');
    renderFloor(floorNum);
}

function renderFloor(floorNum) {
    const container = document.getElementById('floorContent');
    let items;
    let floorTitle;
    let floorDesc;

    if (floorNum === 0) {
        // المرافق العامة
        items = ITEMS.filter(i => i.type === 'مرفق');
        floorTitle = 'المرافق العامة';
        floorDesc = 'كل المرافق والخدمات المتاحة للزوار: المصاعد، دورات المياه، المقهى، المصلى.';
    } else {
        items = ITEMS.filter(i => i.floor_num === floorNum && i.type !== 'مرفق');
        const floorNames = { 1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع' };
        floorTitle = `الطابق ${floorNames[floorNum]}`;

        const descriptions = {
            1: 'يضم الطابق الأول 5 أقسام: عصور ما قبل التاريخ (1A)، القبائل الليبية (1B)، العصر الفينيقي (1C)، الحضارة اليونانية (1D)، والحضارة الرومانية (1E). هنا تجد أقدم مومياء في العالم وزهرة السلفيوم الأسطورية وتماثيل الأباطرة الرومان.',
            2: 'يضم الطابق الثاني العصر الروماني الممتد (2A) بمقتنيات لبدة الكبرى وصبراتة وقوس الإمبراطور سبتيموس سيفيروس، إضافة إلى العصر البيزنطي (2B) بمنحوتاته وتيجان أعمدته ذات الرموز المسيحية.',
            3: 'يضم الطابق الثالث التراث الإسلامي الليبي (3A) بكل تنوعه: المصاحف المخطوطة، تلاوات القراء الليبيين النادرة، الصدرة الليبية وحلي العروس، والبيت الغدامسي بزخارفه الفريدة.',
            4: 'يضم الطابق الرابع 3 أقسام: التنوع الطبيعي (4A) بالنيازك والتجارب التفاعلية، الجهاد الليبي (4B) بمقتنيات شيخ الشهداء عمر المختار، وعودة الحياة (4C)، إضافة إلى المقهى للاستراحة.',
        };
        floorDesc = descriptions[floorNum];
    }

    let floorMapImg = '';
    if (floorNum >= 1 && floorNum <= 4) {
        floorMapImg = `
            <div class="floor-map-container">
                <img src="images/F${floorNum}.jpg" alt="${floorTitle} - الخريطة" class="floor-map-image">
            </div>
        `;
    }

    let html = `
        <div class="floor-info-card">
            <h3>${floorTitle}</h3>
            <p>${floorDesc}</p>
            ${floorMapImg}
        </div>
    `;

    if (items.length === 0) {
        html += '<p style="text-align:center;padding:2rem;color:var(--color-text-muted);">لا توجد عناصر للعرض في هذا القسم.</p>';
    } else {
        html += items.map(buildExhibitCard).join('');
    }

    container.innerHTML = html;
}

function filterByFloor(floorNum) {
    state.selectedFloor = floorNum;
    navigate('floors');
}

// ───────────────────────────────────────────────────────────────
//  عرض كل التحف مع الفلترة
// ───────────────────────────────────────────────────────────────
function renderExhibits() {
    const query = document.getElementById('exhibitsSearch').value.trim();
    const typeFilter = document.getElementById('exhibitsType').value;
    const floorFilter = document.getElementById('exhibitsFloor').value;

    let items = ITEMS;
    if (typeFilter) items = items.filter(i => i.type === typeFilter);
    if (floorFilter) items = items.filter(i => String(i.floor_num) === floorFilter);
    if (query) items = searchItems(query, items, 50);

    const grid = document.getElementById('exhibitsGrid');
    if (items.length === 0) {
        grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--color-text-muted);">لم يتم العثور على نتائج. جرّب كلمات أخرى.</p>';
    } else {
        grid.innerHTML = items.map(buildExhibitCard).join('');
    }
}

// ───────────────────────────────────────────────────────────────
//  عرض تفاصيل قطعة
// ───────────────────────────────────────────────────────────────
function showDetail(itemId) {
    const item = ITEMS.find(i => i.id === itemId);
    if (!item) return;

    const imgHtml = item.image
        ? `<img src="${item.image}" alt="${item.name}" onerror="this.style.display='none';this.parentElement.style.background='linear-gradient(135deg, var(--color-brown), var(--color-brown-darkest))'">`
        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--color-gold);"><svg style="width:80px;height:80px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${getTypeIcon(item.type).match(/<path[^/]*\/>/g)?.join('') || ''}</svg></div>`;

    // ملاحظة: تم حذف عرض الكلمات المفتاحية للمستخدم — تُستخدم للبحث الداخلي فقط

    document.getElementById('detailContent').innerHTML = `
        <div class="detail">
            <div class="detail-hero">
                <div class="detail-image">${imgHtml}</div>
                <div class="detail-info">
                    <span class="detail-badge">${item.type}</span>
                    <h1 class="detail-title">${item.name}</h1>
                    <div class="detail-meta-grid">
                        <div class="detail-meta-item">
                            <span class="detail-meta-label">📍 الطابق</span>
                            <span class="detail-meta-value">${item.floor}</span>
                        </div>
                        ${item.section ? `<div class="detail-meta-item">
                            <span class="detail-meta-label">🗂️ القسم</span>
                            <span class="detail-meta-value">${item.section}</span>
                        </div>` : ''}
                        ${item.hall ? `<div class="detail-meta-item">
                            <span class="detail-meta-label">🚪 القاعة / المكان</span>
                            <span class="detail-meta-value">${item.hall}</span>
                        </div>` : ''}
                        <div class="detail-meta-item">
                            <span class="detail-meta-label">🏷️ الرقم</span>
                            <span class="detail-meta-value">LM-${String(item.id).padStart(4, '0')}</span>
                        </div>
                    </div>
                    <p class="detail-description">${item.description}</p>
                </div>
            </div>
        </div>
    `;

    navigate('detail');
}

// ───────────────────────────────────────────────────────────────
//  الشات بوت
// ───────────────────────────────────────────────────────────────
function openChat() {
    document.getElementById('chatPanel').classList.add('open');
    document.body.classList.add('chat-open');
}

function closeChat() {
    document.getElementById('chatPanel').classList.remove('open');
    document.body.classList.remove('chat-open');
}

function generateBotReply(query) {
    const qn = normalizeArabic(query);

    // أسئلة عامة
    if (['كم طابق', 'عدد الطوابق', 'كم دور', 'عدد الادوار'].some(p => qn.includes(p))) {
        return {
            text: `يتكون متحف السرايا الحمراء من <strong>${MUSEUM_INFO.floors} طوابق</strong>، ويضم <strong>${MUSEUM_INFO.halls} قاعة</strong>. كل طابق يحتوي على أقسام تاريخية مختلفة تساعدك على تنظيم جولتك.`,
            items: []
        };
    }

    if (['وين المتحف', 'اين المتحف', 'موقع المتحف', 'العنوان', 'فين المتحف'].some(p => qn.includes(p))) {
        return {
            text: `📍 يقع متحف السرايا الحمراء في <strong>${MUSEUM_INFO.location}</strong>.`,
            items: []
        };
    }

    if (['مرحبا', 'السلام', 'اهلا', 'هاي', 'hello', 'hi'].some(p => qn.includes(p))) {
        return {
            text: 'أهلاً وسهلاً بك! 🌟 أنا مرشدك الذكي في متحف السرايا الحمراء. اسألني عن أي قطعة أو قسم في المتحف.',
            items: []
        };
    }

    if (['شكرا', 'تسلم', 'thanks'].some(p => qn.includes(p))) {
        return {
            text: 'الشكر لله! 🌹 ودائماً في خدمتك.',
            items: []
        };
    }

    // البحث عن قطع (نتيجة وحدة فقط)
    const results = searchItems(query, ITEMS, 1);

    if (results.length === 0) {
        return {
            text: '❓ لم أجد نتائج تطابق سؤالك. جرّب كلمات أخرى مثل: <strong>مومياء، روماني، إغريقي، عمر المختار، السلفيوم، الصدرة، البيت الغدامسي، المقهى...</strong>',
            items: []
        };
    }

    const top = results[0];
    let text;
    if (top.type === 'مرفق') {
        text = `🛎️ ها هي معلومات <strong>${top.name}</strong>:`;
    } else if (top.type === 'قسم') {
        text = `🏛️ <strong>${top.name}</strong> يقع في الطابق ${top.floor}.`;
    } else {
        text = `✨ وجدت لك <strong>${top.name}</strong> في الطابق ${top.floor} — ${top.hall || ''}:`;
    }

    return { text, items: results };
}

function addChatMessage(role, text, items = [], options = {}) {
    const msgEl = document.createElement('div');
    msgEl.className = `msg msg-${role}`;
    if (options.temporary) msgEl.classList.add('msg-temporary');

    // لو فيه صورة مرفوعة من المستخدم، نعرضها أولاً
    let imageHtml = '';
    if (options.imageUrl) {
        imageHtml = `<img src="${options.imageUrl}" alt="uploaded" class="msg-uploaded-image">`;
    }

    let cardsHtml = '';
    for (const it of items) {
        const meta = `${it.type || ''} • ${UI_TEXTS[currentLang].floorPrefix} ${it.floor || ''}${it.hall ? ' • ' + it.hall : ''}`;
        cardsHtml += `
            <div class="msg-card" onclick="closeChat(); showDetail(${it.id});">
                <div class="msg-card-name">${it.name}</div>
                <div class="msg-card-meta">${meta}</div>
            </div>
        `;
    }

    msgEl.innerHTML = `<div class="msg-content">${imageHtml}${text}${cardsHtml}</div>`;
    document.getElementById('chatMessages').appendChild(msgEl);

    // تمرير لأسفل
    const messages = document.getElementById('chatMessages');
    messages.scrollTop = messages.scrollHeight;

    // نُرجع العنصر عشان نقدر نشيله لاحقاً (مفيد للرسائل المؤقتة)
    return msgEl;
}

// ═══════════════════════════════════════════════════════════════
// عنوان خادم الذكاء الاصطناعي (Python على Render)
// لو تغيّر العنوان لاحقاً، عدّله هنا فقط
// ═══════════════════════════════════════════════════════════════
// عنوان السيرفر فاضي = يستخدم نفس السيرفر اللي تفتح منه الصفحة (localhost محلياً)
const AI_SERVER_URL = '';

// ═══════════════════════════════════════════════════════════════
// إدارة اللغة (Language Management)
// ═══════════════════════════════════════════════════════════════

// نصوص الواجهة باللغتين
const UI_TEXTS = {
    ar: {
        chatTitle: 'اسأل المرشد الذكي',
        chatSubtitle: 'أهلاً، أسعد بخدمتك 🌹',
        inputPlaceholder: 'اكتب سؤالك هنا...',
        langLabel: 'AR',
        thinking: '⏳ جاري التفكير...',
        analyzingImage: '🔍 جاري تحليل الصورة...',
        networkError: 'تعذّر الوصول للخادم. حاول مرة أخرى.',
        imageError: 'تعذّر قراءة الصورة. تأكد من أنها صورة صالحة.',
        floorPrefix: 'الطابق',
        hallPrefix: '',
    },
    en: {
        chatTitle: 'Ask the Smart Guide',
        chatSubtitle: 'Welcome, glad to serve you 🌹',
        inputPlaceholder: 'Type your question here...',
        langLabel: 'EN',
        thinking: '⏳ Thinking...',
        analyzingImage: '🔍 Analyzing image...',
        networkError: 'Could not reach the server. Please try again.',
        imageError: 'Could not read the image. Please make sure it is valid.',
        floorPrefix: 'Floor',
        hallPrefix: '',
    },
};

// اللغة الحالية (مخزنة في الذاكرة فقط — تبدأ بالعربية)
let currentLang = 'ar';

function toggleLanguage() {
    currentLang = (currentLang === 'ar') ? 'en' : 'ar';
    applyLanguageToUI();
}

function applyLanguageToUI() {
    const t = UI_TEXTS[currentLang];

    // عناصر الشات
    const titleEl = document.getElementById('chatTitle');
    const subtitleEl = document.getElementById('chatSubtitle');
    const inputEl = document.getElementById('chatInput');
    const labelEl = document.getElementById('langLabel');

    if (titleEl) titleEl.textContent = t.chatTitle;
    if (subtitleEl) subtitleEl.textContent = t.chatSubtitle;
    if (inputEl) inputEl.placeholder = t.inputPlaceholder;
    if (labelEl) labelEl.textContent = t.langLabel;

    // اتجاه إدخال النص حسب اللغة
    if (inputEl) {
        inputEl.dir = (currentLang === 'ar') ? 'rtl' : 'ltr';
    }
}

// ═══════════════════════════════════════════════════════════════
// إرسال سؤال نصي
// ═══════════════════════════════════════════════════════════════

function askBot(query) {
    if (!query) return;
    addChatMessage('user', query);

    // نعرض رسالة "جاري التفكير" مؤقتاً
    const thinkingMsg = addChatMessage('bot', UI_TEXTS[currentLang].thinking, [], { temporary: true });

    fetch(`${AI_SERVER_URL}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query, lang: currentLang })
    })
    .then(res => res.json())
    .then(reply => {
        // نشيل رسالة التفكير
        if (thinkingMsg) thinkingMsg.remove();
        addChatMessage('bot', reply.text || '...', reply.items || []);
    })
    .catch(err => {
        console.error('AI server error:', err);
        if (thinkingMsg) thinkingMsg.remove();
        addChatMessage('bot', UI_TEXTS[currentLang].networkError, []);
    });
}

// ═══════════════════════════════════════════════════════════════
// رفع صورة من المستخدم والتعرف عليها
// ═══════════════════════════════════════════════════════════════

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // نقرأ الصورة كـ base64 لنعرضها للمستخدم
    const reader = new FileReader();
    reader.onload = function(e) {
        const imageDataUrl = e.target.result;

        // نعرض الصورة في الشات كرسالة من المستخدم
        addChatMessage('user', '', [], { imageUrl: imageDataUrl });

        // نعرض رسالة "جاري التحليل"
        const analyzingMsg = addChatMessage('bot', UI_TEXTS[currentLang].analyzingImage, [], { temporary: true });

        // نرسل الصورة للسيرفر
        fetch(`${AI_SERVER_URL}/api/identify-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image_base64: imageDataUrl,
                lang: currentLang
            })
        })
        .then(res => res.json())
        .then(reply => {
            if (analyzingMsg) analyzingMsg.remove();
            addChatMessage('bot', reply.text || '...', reply.items || []);
        })
        .catch(err => {
            console.error('Image identification error:', err);
            if (analyzingMsg) analyzingMsg.remove();
            addChatMessage('bot', UI_TEXTS[currentLang].networkError, []);
        });
    };
    reader.onerror = function() {
        addChatMessage('bot', UI_TEXTS[currentLang].imageError, []);
    };
    reader.readAsDataURL(file);

    // نمسح قيمة الـ input عشان يقدر يرفع نفس الصورة مرة ثانية لو حب
    event.target.value = '';
}


// ───────────────────────────────────────────────────────────────
//  ربط الأحداث
// ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // التنقل في الشريط الجانبي
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            navigate(view);
        });
    });

    // فتح/إغلاق الشات
    document.getElementById('chatToggleBtn').addEventListener('click', openChat);

    // الروبوت العائم — يفتح الشات عند النقر
    const mascot = document.getElementById('mascotFloat');
    if (mascot) {
        mascot.addEventListener('click', openChat);
        // إظهار الرسالة التلقائية في أول زيارة
        setTimeout(() => mascot.classList.add('first-visit'), 1200);
    }

    // إرسال رسالة الشات
    document.getElementById('chatForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('chatInput');
        const query = input.value.trim();
        if (query) {
            askBot(query);
            input.value = '';
        }
    });

    // فلاتر صفحة التحف
    ['exhibitsSearch', 'exhibitsType', 'exhibitsFloor'].forEach(id => {
        document.getElementById(id).addEventListener('input', renderExhibits);
        document.getElementById(id).addEventListener('change', renderExhibits);
    });

    // البناء الأولي
    renderFeatured();

    // ───────────────────────────────────────────────────────────────
    //  منطق زر القائمة على الموبايل
    // ───────────────────────────────────────────────────────────────
    const sidebar = document.querySelector('.sidebar');
    const menuBtn = document.getElementById('mobileMenuBtn');
    const backdrop = document.getElementById('sidebarBackdrop');

    function openSidebar() {
        sidebar?.classList.add('open');
        backdrop?.classList.add('show');
    }
    function closeSidebar() {
        sidebar?.classList.remove('open');
        backdrop?.classList.remove('show');
    }

    menuBtn?.addEventListener('click', openSidebar);
    backdrop?.addEventListener('click', closeSidebar);

    // أغلق الشريط لما المستخدم يختار صفحة على الجوال
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            if (window.innerWidth <= 768) closeSidebar();
        });
    });

    // ───────────────────────────────────────────────────────────────
    //  Service Worker معطّل أثناء التطوير + يلغي أي تسجيل سابق
    //  (هذا يحل مشكلة الكاش لما نحدّث ملفات الـ AI)
    // ───────────────────────────────────────────────────────────────
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(regs => {
            for (const reg of regs) {
                reg.unregister();
                console.log('✗ Service Worker unregistered (development mode)');
            }
        });
        // نمسح الكاش القديم
        if ('caches' in window) {
            caches.keys().then(names => names.forEach(n => caches.delete(n)));
        }
    }

    // ───────────────────────────────────────────────────────────────
    //  دعم اختصارات PWA (مثل #chat أو #exhibits)
    // ───────────────────────────────────────────────────────────────
    const hash = window.location.hash.substring(1);
    if (hash === 'chat') {
        setTimeout(openChat, 500);
    } else if (['floors', 'exhibits', 'map', 'about'].includes(hash)) {
        navigate(hash);
    }
});
