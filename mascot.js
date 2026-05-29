// ═══════════════════════════════════════════════════════════════
//  شخصية روبوت السرايا — مرشد المتحف الذكي
//  Mascot SVG — Robot in traditional Libyan dress
// ═══════════════════════════════════════════════════════════════

const MASCOT_SVG = `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" class="mascot-svg" aria-hidden="true">

    <!-- التعريفات (gradients & filters) -->
    <defs>
        <!-- تدرج الجرد الأبيض -->
        <linearGradient id="jardGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FAF1E3"/>
            <stop offset="60%" stop-color="#F5E6D0"/>
            <stop offset="100%" stop-color="#E8D5B7"/>
        </linearGradient>

        <!-- تدرج جسم الروبوت المعدني -->
        <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F5E6D0"/>
            <stop offset="50%" stop-color="#E8D5B7"/>
            <stop offset="100%" stop-color="#D4B57A"/>
        </linearGradient>

        <!-- تدرج الشاشية الحمراء -->
        <linearGradient id="shashiaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#9B3535"/>
            <stop offset="50%" stop-color="#7B2C2C"/>
            <stop offset="100%" stop-color="#5B2020"/>
        </linearGradient>

        <!-- تدرج شاشة الوجه -->
        <radialGradient id="faceScreen" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#3D2B1F"/>
            <stop offset="100%" stop-color="#1F1208"/>
        </radialGradient>

        <!-- تدرج العين (وهج خفيف) -->
        <radialGradient id="eyeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FAF1E3"/>
            <stop offset="70%" stop-color="#D4B57A"/>
            <stop offset="100%" stop-color="#B8935A"/>
        </radialGradient>

        <!-- ظل ناعم -->
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
            <feOffset dx="0" dy="2"/>
            <feComponentTransfer><feFuncA type="linear" slope="0.3"/></feComponentTransfer>
            <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>

        <!-- نمط زخرفي على الجرد (خطوط ليبية تقليدية) -->
        <pattern id="jardStripes" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <line x1="0" y1="10" x2="20" y2="10" stroke="#D4B57A" stroke-width="0.3" opacity="0.5"/>
        </pattern>
    </defs>

    <!-- ظل أسفل الشخصية -->
    <ellipse cx="100" cy="250" rx="55" ry="6" fill="#2D1F15" opacity="0.18"/>

    <!-- مجموعة الجسم الكاملة (للتحريك) -->
    <g class="mascot-body">

        <!-- ╔══ الجرد (الرداء التقليدي الأبيض) ══╗ -->
        <g class="jard-group">
            <!-- الجزء الأساسي من الجرد -->
            <path d="M 35 140
                     Q 30 175 35 220
                     Q 40 235 50 240
                     L 150 240
                     Q 160 235 165 220
                     Q 170 175 165 140
                     Q 145 130 100 130
                     Q 55 130 35 140 Z"
                  fill="url(#jardGrad)"
                  stroke="#C4A170"
                  stroke-width="1.2"
                  filter="url(#softShadow)"/>

            <!-- النقش الزخرفي على الجرد -->
            <path d="M 35 140 Q 30 175 35 220 Q 40 235 50 240 L 150 240 Q 160 235 165 220 Q 170 175 165 140 Q 145 130 100 130 Q 55 130 35 140 Z"
                  fill="url(#jardStripes)"/>

            <!-- ثنيات الجرد العمودية -->
            <path d="M 60 145 Q 58 200 62 235" stroke="#C4A170" stroke-width="0.8" fill="none" opacity="0.6"/>
            <path d="M 85 145 Q 83 200 87 238" stroke="#C4A170" stroke-width="0.8" fill="none" opacity="0.6"/>
            <path d="M 115 145 Q 117 200 113 238" stroke="#C4A170" stroke-width="0.8" fill="none" opacity="0.6"/>
            <path d="M 140 145 Q 142 200 138 235" stroke="#C4A170" stroke-width="0.8" fill="none" opacity="0.6"/>

            <!-- الطية العلوية للجرد على الكتف -->
            <path d="M 30 140
                     Q 50 120 100 118
                     Q 150 120 170 140
                     Q 170 148 165 152
                     Q 130 140 100 140
                     Q 70 140 35 152
                     Q 30 148 30 140 Z"
                  fill="#FAF1E3"
                  stroke="#C4A170"
                  stroke-width="1"/>

            <!-- شريط ذهبي زخرفي على حافة الجرد -->
            <path d="M 38 145 Q 50 138 100 138 Q 150 138 162 145"
                  stroke="#B8935A" stroke-width="1.5" fill="none" opacity="0.8"/>

            <!-- نقطة زخرفية وسط الصدر -->
            <circle cx="100" cy="155" r="2.5" fill="#B8935A"/>
            <circle cx="100" cy="155" r="1" fill="#FAF1E3"/>
        </g>

        <!-- ╔══ الذراعان (تبرزان قليلاً من الجرد) ══╗ -->
        <g class="arms">
            <!-- الذراع اليسرى (تحية ودودة) -->
            <g class="arm-left">
                <ellipse cx="32" cy="175" rx="10" ry="22" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1" transform="rotate(-15 32 175)"/>
                <!-- اليد -->
                <circle cx="28" cy="155" r="9" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1"/>
                <!-- خط مفصل اليد -->
                <line x1="22" y1="152" x2="34" y2="158" stroke="#97744A" stroke-width="0.8" opacity="0.6"/>
            </g>

            <!-- الذراع اليمنى (تشير قليلاً) -->
            <g class="arm-right">
                <ellipse cx="168" cy="175" rx="10" ry="22" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1" transform="rotate(15 168 175)"/>
                <circle cx="172" cy="155" r="9" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1"/>
                <line x1="166" y1="152" x2="178" y2="158" stroke="#97744A" stroke-width="0.8" opacity="0.6"/>
            </g>
        </g>

        <!-- ╔══ العنق ══╗ -->
        <rect x="88" y="115" width="24" height="18" rx="3" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1"/>
        <line x1="88" y1="122" x2="112" y2="122" stroke="#97744A" stroke-width="0.5" opacity="0.5"/>
        <line x1="88" y1="127" x2="112" y2="127" stroke="#97744A" stroke-width="0.5" opacity="0.5"/>

        <!-- ╔══ الرأس ══╗ -->
        <g class="head">
            <!-- الرأس الأساسي (شكل مدوّر مربع) -->
            <rect x="50" y="50"
                  width="100" height="78"
                  rx="22" ry="22"
                  fill="url(#bodyGrad)"
                  stroke="#97744A"
                  stroke-width="1.5"
                  filter="url(#softShadow)"/>

            <!-- "أذنان" جانبيتان (سماعات الروبوت) -->
            <ellipse cx="47" cy="90" rx="6" ry="14" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1"/>
            <circle cx="47" cy="90" r="3" fill="#B8935A"/>
            <ellipse cx="153" cy="90" rx="6" ry="14" fill="url(#bodyGrad)" stroke="#97744A" stroke-width="1"/>
            <circle cx="153" cy="90" r="3" fill="#B8935A"/>

            <!-- شاشة الوجه -->
            <rect x="62" y="68"
                  width="76" height="48"
                  rx="14" ry="14"
                  fill="url(#faceScreen)"
                  stroke="#0F0904"
                  stroke-width="1"/>

            <!-- وهج خفيف على الشاشة (انعكاس) -->
            <rect x="62" y="68" width="76" height="20" rx="14"
                  fill="#FAF1E3" opacity="0.06"/>

            <!-- العينان -->
            <g class="eyes">
                <!-- العين اليسرى -->
                <g class="eye-left">
                    <circle cx="83" cy="92" r="9" fill="url(#eyeGlow)"/>
                    <circle cx="83" cy="92" r="5" fill="#2D1F15" class="pupil-left"/>
                    <circle cx="85" cy="89" r="2" fill="#FAF1E3"/>
                </g>
                <!-- العين اليمنى -->
                <g class="eye-right">
                    <circle cx="117" cy="92" r="9" fill="url(#eyeGlow)"/>
                    <circle cx="117" cy="92" r="5" fill="#2D1F15" class="pupil-right"/>
                    <circle cx="119" cy="89" r="2" fill="#FAF1E3"/>
                </g>
            </g>

            <!-- جفنا العين (للرفّ — مخفيان افتراضياً) -->
            <rect class="eyelid eyelid-left" x="74" y="82" width="18" height="0" fill="url(#bodyGrad)" rx="2"/>
            <rect class="eyelid eyelid-right" x="108" y="82" width="18" height="0" fill="url(#bodyGrad)" rx="2"/>

            <!-- الفم/الابتسامة -->
            <path class="mouth" d="M 87 108 Q 100 116 113 108"
                  stroke="#B8935A" stroke-width="2.5"
                  fill="none" stroke-linecap="round"/>
        </g>

        <!-- ╔══ الشاشية (الطاقية الليبية التقليدية) ══╗ -->
        <g class="shashia">
            <!-- قاعدة الشاشية -->
            <ellipse cx="100" cy="50" rx="48" ry="10" fill="#5B2020"/>

            <!-- جسم الشاشية المخروطي قليلاً -->
            <path d="M 56 50
                     Q 56 22 100 18
                     Q 144 22 144 50
                     Q 130 56 100 56
                     Q 70 56 56 50 Z"
                  fill="url(#shashiaGrad)"
                  stroke="#3D1414"
                  stroke-width="1.2"
                  filter="url(#softShadow)"/>

            <!-- خطوط الشاشية الزخرفية -->
            <path d="M 58 35 Q 100 32 142 35" stroke="#5B2020" stroke-width="0.6" fill="none" opacity="0.6"/>
            <path d="M 60 42 Q 100 39 140 42" stroke="#5B2020" stroke-width="0.6" fill="none" opacity="0.5"/>

            <!-- زر علوي ذهبي -->
            <circle cx="100" cy="20" r="4" fill="#B8935A" stroke="#97744A" stroke-width="0.5"/>
            <circle cx="99" cy="19" r="1.5" fill="#FAF1E3" opacity="0.7"/>

            <!-- شُرّابة (tassel) صغيرة -->
            <line x1="100" y1="18" x2="100" y2="12" stroke="#97744A" stroke-width="1.2"/>
            <circle cx="100" cy="10" r="2.5" fill="#B8935A"/>

            <!-- خيوط الشرابة المتدلية -->
            <line x1="100" y1="11" x2="98" y2="6" stroke="#B8935A" stroke-width="0.6"/>
            <line x1="100" y1="11" x2="102" y2="6" stroke="#B8935A" stroke-width="0.6"/>
            <line x1="100" y1="11" x2="100" y2="5" stroke="#B8935A" stroke-width="0.6"/>
        </g>
    </g>
</svg>`;

// نسخة مصغرة للأفاتار في الشات
const MASCOT_AVATAR_SVG = `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" class="mascot-avatar-svg" aria-hidden="true">
    <defs>
        <linearGradient id="bodyGradMini" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F5E6D0"/>
            <stop offset="100%" stop-color="#D4B57A"/>
        </linearGradient>
        <linearGradient id="shashiaGradMini" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#9B3535"/>
            <stop offset="100%" stop-color="#5B2020"/>
        </linearGradient>
        <radialGradient id="faceScreenMini" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#3D2B1F"/>
            <stop offset="100%" stop-color="#1F1208"/>
        </radialGradient>
    </defs>
    <!-- الرأس فقط للأفاتار -->
    <rect x="40" y="55" width="120" height="95" rx="26" fill="url(#bodyGradMini)" stroke="#97744A" stroke-width="1.5"/>
    <ellipse cx="35" cy="100" rx="7" ry="16" fill="url(#bodyGradMini)" stroke="#97744A"/>
    <ellipse cx="165" cy="100" rx="7" ry="16" fill="url(#bodyGradMini)" stroke="#97744A"/>
    <rect x="55" y="75" width="90" height="60" rx="16" fill="url(#faceScreenMini)"/>
    <circle cx="80" cy="105" r="11" fill="#D4B57A"/>
    <circle cx="80" cy="105" r="6" fill="#2D1F15"/>
    <circle cx="82" cy="102" r="2.5" fill="#FAF1E3"/>
    <circle cx="120" cy="105" r="11" fill="#D4B57A"/>
    <circle cx="120" cy="105" r="6" fill="#2D1F15"/>
    <circle cx="122" cy="102" r="2.5" fill="#FAF1E3"/>
    <path d="M 85 125 Q 100 134 115 125" stroke="#B8935A" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- شاشية -->
    <ellipse cx="100" cy="55" rx="58" ry="11" fill="#5B2020"/>
    <path d="M 45 55 Q 45 22 100 18 Q 155 22 155 55 Q 135 62 100 62 Q 65 62 45 55 Z"
          fill="url(#shashiaGradMini)" stroke="#3D1414" stroke-width="1.2"/>
    <circle cx="100" cy="20" r="5" fill="#B8935A"/>
    <line x1="100" y1="18" x2="100" y2="11" stroke="#97744A" stroke-width="1.5"/>
    <circle cx="100" cy="9" r="3" fill="#B8935A"/>
</svg>`;

// حقن الـ SVGs بعد التحميل
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.mascot-target').forEach(el => {
        el.innerHTML = MASCOT_SVG;
    });
    document.querySelectorAll('.mascot-avatar-target').forEach(el => {
        el.innerHTML = MASCOT_AVATAR_SVG;
    });
});
