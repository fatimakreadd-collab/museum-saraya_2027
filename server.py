# -*- coding: utf-8 -*-
"""
خادم Flask لمتحف السرايا الحمراء — النسخة المحدّثة (2)
Updated Flask Server for Red Saraya Museum

التحديثات في هذه النسخة:
1. دعم لغتين (عربي / إنجليزي) عبر بارامتر `lang`
2. ميزة جديدة: التعرف على الصور المرسلة من المستخدم (Image Recognition)
3. الرد الافتراضي عند عدم وجود معلومة:
   "المعلومة غير متوفرة الآن، ولا يزال النظام في مرحلة التطوير"
4. الكلمات المفتاحية (keywords) لا تُرسل للمستخدم أبداً (داخلية فقط)

طريقة التشغيل:
    python server.py
ثم افتح المتصفح:
    http://localhost:5000
"""

import os
import io
import base64
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from chatbot import SmartGuide
from data import MUSEUM_INFO, ITEMS, FLOORS

# مكتبات معالجة الصور
from PIL import Image
import imagehash


# نختار مكان ملفات الموقع تلقائياً
STATIC_DIR = "static" if os.path.isdir("static") else "."

app = Flask(__name__, static_folder=STATIC_DIR, static_url_path="")

# تفعيل CORS — يسمح لـ Netlify بطلب API من Render
CORS(app, resources={
    r"/api/*": {"origins": "*"}
})

# ═══════════════════════════════════════════════════════════════
# تحميل المرشد الذكي + بناء قاعدة بيانات هاش الصور
# ═══════════════════════════════════════════════════════════════
print("🤖 جاري تحميل المرشد الذكي...")
guide = SmartGuide()
print(f"✅ المرشد جاهز! ({len(ITEMS)} قطعة، {guide.matrix.shape[1]} كلمة في القاموس)")

# ─── بناء فهرس الصور لميزة التعرف على الصور ───
print("🖼️  جاري بناء فهرس الصور...")

# قائمة من (item, hashes_dict) لكل قطعة لها صورة
# hashes_dict يحتوي على عدة بصمات: pHash, dHash, aHash, wHash
IMAGE_HASHES = []

def compute_image_hashes(image_path):
    """
    يحسب 4 بصمات مختلفة للصورة:
    - pHash (perceptual): مقاوم للتغييرات الطفيفة في اللون والإضاءة
    - dHash (difference): مقاوم للإضاءة والسطوع
    - aHash (average): سريع وبسيط
    - wHash (wavelet): مقاوم للقص والتدوير البسيط
    
    استخدام 4 بصمات يزيد دقة التعرف على الصور من زوايا مختلفة.
    """
    try:
        img = Image.open(image_path)
        # نحول لـ RGB لو كانت RGBA أو غيرها (تجنب أخطاء)
        if img.mode != 'RGB':
            img = img.convert('RGB')
        return {
            'phash': imagehash.phash(img, hash_size=16),
            'dhash': imagehash.dhash(img, hash_size=16),
            'ahash': imagehash.average_hash(img, hash_size=16),
            'whash': imagehash.whash(img, hash_size=16),
        }
    except Exception as e:
        print(f"   ⚠️ خطأ في قراءة {image_path}: {e}")
        return None


# نبني فهرس الصور من القطع التي لها حقل image
# ─── قاعدة جديدة: لما قطعتين تستخدمان نفس الصورة (مثلاً "قسم التراث الإسلامي" 
#     و"الصدرة الليبية" يشتركان في نفس الصورة)، نختار التحفة قبل القسم.
#     لأن الزائر صور قطعة محددة، مش قسم عام. ─── 
images_root = os.path.join(STATIC_DIR, "images")
SECTION_TYPE_AR = "قسم"  # نوع القسم في data.py (نتجنب تكراره عند تطابق صورة)

# نجمّع كل القطع حسب اسم الصورة، ثم نختار "الأفضل" لكل صورة
_items_by_image = {}
for item in ITEMS:
    img_name = item.get("image", "")
    if not img_name:
        continue
    _items_by_image.setdefault(img_name, []).append(item)

loaded_images = 0
skipped_sections = 0
for img_name, candidates in _items_by_image.items():
    img_path = os.path.join(images_root, img_name)
    if not os.path.exists(img_path):
        continue
    
    # نختار قطعة وحدة من المجموعة — التحفة قبل القسم
    if len(candidates) == 1:
        chosen = candidates[0]
    else:
        # في تكرار — نفضل أي قطعة غير "قسم"
        non_sections = [c for c in candidates if c.get("type", "") != SECTION_TYPE_AR]
        chosen = non_sections[0] if non_sections else candidates[0]
        skipped_sections += len(candidates) - 1  # للتشخيص فقط
    
    hashes = compute_image_hashes(img_path)
    if hashes is not None:
        IMAGE_HASHES.append((chosen, hashes))
        loaded_images += 1

print(f"✅ فهرس الصور جاهز! ({loaded_images} صورة × 4 بصمات)")
if skipped_sections:
    print(f"   ℹ️  تم تجاوز {skipped_sections} قطعة من نوع 'قسم' (لأن تحفة محددة تشاركها نفس الصورة)")
print(f"📁 مجلد الملفات الثابتة: {STATIC_DIR}\n")


# ═══════════════════════════════════════════════════════════════
# دالة مساعدة: تنظيف العناصر قبل إرسالها للمستخدم
# ═══════════════════════════════════════════════════════════════

# الحقول الداخلية اللي ما نبيها تطلع للمستخدم
INTERNAL_FIELDS = {"keywords"}

def sanitize_item(item, lang="ar"):
    """
    يحذف الحقول الداخلية (مثل keywords) ويختار اللغة المناسبة.
    
    لو lang == "en": نُرجع الحقول الإنجليزية باسماء الحقول العربية
                      (عشان الواجهة الأمامية تشتغل بنفس الكود)
    لو lang == "ar": نُرجع الحقول العربية كما هي
    """
    if lang == "en":
        # نبني نسخة إنجليزية كاملة
        clean = {
            "id": item.get("id"),
            "type": item.get("type_en", item.get("type", "")),
            "name": item.get("name_en", item.get("name", "")),
            "floor": item.get("floor_en", item.get("floor", "")),
            "floor_num": item.get("floor_num"),
            "section": item.get("section_en", item.get("section", "")),
            "hall": item.get("hall_en", item.get("hall", "")),
            "description": item.get("description_en", item.get("description", "")),
            "image": item.get("image", ""),
            "featured": item.get("featured", False),
        }
    else:
        # العربي — نسخ كل شيء عدا الحقول الداخلية والإنجليزية
        clean = {
            "id": item.get("id"),
            "type": item.get("type", ""),
            "name": item.get("name", ""),
            "floor": item.get("floor", ""),
            "floor_num": item.get("floor_num"),
            "section": item.get("section", ""),
            "hall": item.get("hall", ""),
            "description": item.get("description", ""),
            "image": item.get("image", ""),
            "featured": item.get("featured", False),
        }
    return clean


# ═══════════════════════════════════════════════════════════════
# الرسائل بلغتين (Bilingual Messages)
# ═══════════════════════════════════════════════════════════════
MESSAGES = {
    "ar": {
        "empty_query": "اكتب سؤالك من فضلك.",
        "greeting": "أهلاً وسهلاً بك! 🌟 أنا مرشدك الذكي في متحف السرايا الحمراء. اسألني عن أي قطعة أو قسم.",
        "thanks": "الشكر لله! 🌹 ودائماً في خدمتك.",
        "floors_info": f"يتكون متحف السرايا الحمراء من <strong>{MUSEUM_INFO['floors']} طوابق</strong>، ويضم <strong>{MUSEUM_INFO['halls']} قاعة</strong>. كل طابق يحتوي على أقسام تاريخية مختلفة.",
        "location_info": f"📍 يقع متحف السرايا الحمراء في <strong>{MUSEUM_INFO['location']}</strong>.",
        "not_found": "المعلومة غير متوفرة الآن، ولا يزال النظام في مرحلة التطوير.",
        "found_item": "✨ وجدت لك <strong>{name}</strong> في الطابق {floor}",
        "found_section": "🏛️ <strong>{name}</strong> يقع في الطابق {floor}.",
        "found_facility": "🛎️ ها هي معلومات <strong>{name}</strong>:",
        "image_recognized": "🖼️ تعرّفت على الصورة! هذه <strong>{name}</strong>:",
        "image_maybe": "🤔 الصورة تشبه <strong>{name}</strong> — هل هذي اللي تقصد؟ لو لا، جرّب صورة أوضح.",
        "image_suggestions": "🤷 ما تعرّفت على الصورة بدقة. هل هي إحدى هذي القطع؟",
        "image_not_recognized": "المعلومة غير متوفرة الآن، ولا يزال النظام في مرحلة التطوير.",
        "image_error": "تعذّر قراءة الصورة. تأكد من رفع صورة سليمة.",
    },
    "en": {
        "empty_query": "Please type your question.",
        "greeting": "Welcome! 🌟 I'm your smart guide at the Red Saraya Museum. Ask me about any artifact or section.",
        "thanks": "You're welcome! 🌹 Always at your service.",
        "floors_info": f"The Red Saraya Museum consists of <strong>{MUSEUM_INFO['floors']} floors</strong> and <strong>{MUSEUM_INFO['halls']} halls</strong>. Each floor has different historical sections.",
        "location_info": f"📍 The Red Saraya Museum is located in <strong>{MUSEUM_INFO['location_en']}</strong>.",
        "not_found": "The information is currently unavailable. The system is still under development.",
        "found_item": "✨ Found <strong>{name}</strong> on the {floor} floor",
        "found_section": "🏛️ <strong>{name}</strong> is located on the {floor} floor.",
        "found_facility": "🛎️ Here is information about <strong>{name}</strong>:",
        "image_recognized": "🖼️ Image recognized! This is <strong>{name}</strong>:",
        "image_maybe": "🤔 This image looks like <strong>{name}</strong> — is this what you meant? If not, try a clearer photo.",
        "image_suggestions": "🤷 Couldn't identify the image precisely. Is it one of these items?",
        "image_not_recognized": "The information is currently unavailable. The system is still under development.",
        "image_error": "Could not read the image. Please make sure to upload a valid image.",
    },
}


def get_lang(data):
    """نقرأ اللغة من الطلب — default = العربية"""
    lang = (data.get("lang") or "ar").lower().strip()
    return "en" if lang in ("en", "english", "eng") else "ar"


# ═══════════════════════════════════════════════════════════════
# الصفحة الرئيسية → نخدم index.html
# ═══════════════════════════════════════════════════════════════

@app.route("/")
def home():
    return send_from_directory(STATIC_DIR, "index.html")


# ═══════════════════════════════════════════════════════════════
# مسار الصور المرن — يبحث في عدة أماكن
# ═══════════════════════════════════════════════════════════════

@app.route("/images/<path:filename>")
def serve_image(filename):
    candidates = [
        (os.path.join(STATIC_DIR, "images"), filename),
        ("images", filename),
        (".", filename),
        (os.path.join(STATIC_DIR, "images", "icons"), filename),
        ("icons", filename),
    ]
    for directory, fname in candidates:
        full_path = os.path.join(directory, fname)
        if os.path.exists(full_path):
            return send_from_directory(directory, fname)
    return "Image not found", 404


# ═══════════════════════════════════════════════════════════════
# API: الإجابة عن أسئلة المستخدم النصية
# ═══════════════════════════════════════════════════════════════

@app.route("/api/ask", methods=["POST"])
def ask():
    """
    استقبال سؤال نصي من المتصفح والرد عليه باستخدام AI.

    Body المتوقع:
        {
            "query": "وين سبتيموس سيفيروس؟",
            "lang":  "ar"   ← أو "en"
        }

    الإرجاع:
        {
            "found": true,
            "text": "✨ وجدت لك ...",
            "items": [ {...} ],   ← الكلمات المفتاحية محذوفة دائماً
            "confidence": 0.72,
            "lang": "ar"
        }
    """
    data = request.get_json(silent=True) or {}
    query = (data.get("query") or "").strip()
    lang = get_lang(data)
    M = MESSAGES[lang]

    if not query:
        return jsonify({"found": False, "text": M["empty_query"], "items": [], "lang": lang})

    qn = query.lower()

    # ─── تحيات ───
    if any(p in qn for p in ["مرحبا", "السلام", "اهلا", "أهلا", "هاي", "hello", "hi ", "hey"]):
        return jsonify({"found": True, "text": M["greeting"], "items": [], "confidence": 1.0, "lang": lang})

    # ─── شكر ───
    if any(p in qn for p in ["شكرا", "تسلم", "thanks", "thank you"]):
        return jsonify({"found": True, "text": M["thanks"], "items": [], "confidence": 1.0, "lang": lang})

    # ─── كم طابق ───
    if any(p in qn for p in ["كم طابق", "عدد الطوابق", "كم دور", "عدد الادوار",
                              "how many floors", "number of floors"]):
        return jsonify({"found": True, "text": M["floors_info"], "items": [], "confidence": 1.0, "lang": lang})

    # ─── موقع المتحف ───
    if any(p in qn for p in ["وين المتحف", "اين المتحف", "موقع المتحف", "العنوان", "فين المتحف",
                              "where is the museum", "museum location", "museum address"]):
        return jsonify({"found": True, "text": M["location_info"], "items": [], "confidence": 1.0, "lang": lang})

    # ─── هنا يبدأ شغل الذكاء الاصطناعي (TF-IDF + Cosine Similarity) ───
    results = guide.search(query, top_k=1, min_score=0.05)

    if not results:
        # ⭐ الرد الافتراضي حسب طلب المستخدم
        return jsonify({
            "found": False,
            "text": M["not_found"],
            "items": [],
            "confidence": 0.0,
            "lang": lang,
        })

    top, confidence = results[0]

    # نظّف العنصر للغة المختارة (يحذف keywords ويختار الترجمة)
    clean_top = sanitize_item(top, lang=lang)

    # نص الرد حسب نوع العنصر
    item_type_ar = top.get("type", "")
    if item_type_ar == "مرفق":
        text = M["found_facility"].format(name=clean_top["name"])
    elif item_type_ar == "قسم":
        text = M["found_section"].format(name=clean_top["name"], floor=clean_top["floor"])
    else:
        # تحفة أو ركن تفاعلي أو مجسم تراثي
        text = M["found_item"].format(name=clean_top["name"], floor=clean_top["floor"])
        if clean_top.get("hall"):
            text += f" — {clean_top['hall']}"
        text += ":"

    return jsonify({
        "found": True,
        "text": text,
        "items": [clean_top],
        "confidence": round(confidence, 3),
        "lang": lang,
    })


# ═══════════════════════════════════════════════════════════════
# API: التعرف على صورة مرفوعة من المستخدم (تحسين شامل بعدة بصمات)
# ═══════════════════════════════════════════════════════════════

# الأوزان المخصصة لكل نوع بصمة (مجموعها يساوي 1)
HASH_WEIGHTS = {
    'phash': 0.35,   # الأعلى وزناً — البصمة الإدراكية الأقوى
    'dhash': 0.30,   # ممتاز لمقاومة الإضاءة
    'ahash': 0.15,   # سريع لكن أقل دقة
    'whash': 0.20,   # ممتاز لمقاومة القص والتدوير
}

# ─── حدود الثقة (نظام ٤ مستويات) ───
# المسافة 0..HIGH_CONFIDENCE_MAX            → ثقة عالية ✨ (تطابق مؤكد)
# HIGH_CONFIDENCE_MAX..MEDIUM_CONFIDENCE_MAX → ثقة متوسطة 🤔 (محتمل، نسأل المستخدم)
# MEDIUM_CONFIDENCE_MAX..LOW_CONFIDENCE_MAX  → ثقة منخفضة 🤷 (نعرض أفضل ٣ احتمالات)
# أكبر من LOW_CONFIDENCE_MAX                → غير معروف ❌
HIGH_CONFIDENCE_MAX = 30      # تطابق قوي — نعرض النتيجة مباشرة
MEDIUM_CONFIDENCE_MAX = 120   # تطابق محتمل — نسأل المستخدم لو هذا اللي يقصد (رُفع من 95)
LOW_CONFIDENCE_MAX = 220      # نعرض أفضل ٣ احتمالات بدل ما نرفض رد

# للتوافق مع باقي الكود (مثل /api/info)
IMAGE_MATCH_THRESHOLD = LOW_CONFIDENCE_MAX

@app.route("/api/identify-image", methods=["POST"])
def identify_image():
    """
    استقبال صورة من المستخدم والتعرف عليها باستخدام 4 بصمات مختلفة.

    تقبل طريقتين:
    1) رفع ملف صورة بـ multipart/form-data (الحقل: image)
    2) إرسال صورة base64 في JSON: {"image_base64": "...", "lang": "ar"}

    التحسينات في هذه النسخة:
    - نستخدم 4 بصمات مختلفة (pHash + dHash + aHash + wHash)
    - نحسب درجة مركّبة بأوزان لكل بصمة
    - مقاوم لاختلافات الإضاءة والزاوية والحجم
    """
    # نقرأ اللغة (من form أو من JSON)
    if request.is_json:
        data = request.get_json(silent=True) or {}
        lang = get_lang(data)
    else:
        lang = "en" if (request.form.get("lang", "ar").lower() == "en") else "ar"

    M = MESSAGES[lang]

    # نحاول قراءة الصورة من الطلب
    image = None
    try:
        if "image" in request.files:
            file = request.files["image"]
            if file.filename:
                image = Image.open(file.stream)
        elif request.is_json:
            data = request.get_json(silent=True) or {}
            b64 = data.get("image_base64", "")
            if b64:
                if "," in b64:
                    b64 = b64.split(",", 1)[1]
                img_bytes = base64.b64decode(b64)
                image = Image.open(io.BytesIO(img_bytes))
    except Exception as e:
        print(f"⚠️ خطأ في قراءة الصورة: {e}")
        return jsonify({
            "found": False, "text": M["image_error"],
            "items": [], "confidence": 0.0, "lang": lang,
        })

    if image is None:
        return jsonify({
            "found": False, "text": M["image_error"],
            "items": [], "confidence": 0.0, "lang": lang,
        })

    # ─── نحسب البصمات الأربع للصورة المرفوعة ─── 
    try:
        if image.mode != 'RGB':
            image = image.convert('RGB')
        user_hashes = {
            'phash': imagehash.phash(image, hash_size=16),
            'dhash': imagehash.dhash(image, hash_size=16),
            'ahash': imagehash.average_hash(image, hash_size=16),
            'whash': imagehash.whash(image, hash_size=16),
        }
    except Exception as e:
        print(f"⚠️ خطأ في حساب البصمات: {e}")
        return jsonify({
            "found": False, "text": M["image_error"],
            "items": [], "confidence": 0.0, "lang": lang,
        })

    # ─── نقارنها مع كل صور المتحف ─── 
    best_item = None
    best_score = float("inf")
    all_scores = []  # للتشخيص

    for item, item_hashes in IMAGE_HASHES:
        # تجاهل صور خرائط الطوابق العامة في التعرف
        img_name = item.get("image", "")
        if img_name in ("F1.jpg", "F2.jpg", "F3.jpg", "F4.jpg"):
            continue

        # نحسب المسافة لكل بصمة
        distances = {}
        for hash_type in ('phash', 'dhash', 'ahash', 'whash'):
            distances[hash_type] = user_hashes[hash_type] - item_hashes[hash_type]

        # ─── الدرجة المركّبة بأوزان ───
        # كل ما قلت = تطابق أفضل
        weighted_score = sum(
            distances[ht] * HASH_WEIGHTS[ht] for ht in distances
        )

        all_scores.append((item, weighted_score, distances))

        if weighted_score < best_score:
            best_score = weighted_score
            best_item = item

    # طبع أفضل 3 نتائج للتشخيص (يساعد لو في مشكلة)
    all_scores.sort(key=lambda x: x[1])
    print(f"\n🔍 أفضل 3 نتائج للصورة المرفوعة:")
    for item, score, distances in all_scores[:3]:
        print(f"   - {item['name'][:40]:40} | score={score:6.2f} | {distances}")

    # ─── نقرر مستوى الثقة (4 مستويات الآن) ─── 
    # حالة ١: لا يوجد أي مرشح
    if best_item is None:
        print(f"   ❌ لا توجد صور في الفهرس!")
        return jsonify({
            "found": False,
            "text": M["image_not_recognized"],
            "items": [], "confidence": 0.0, "distance": -1, "lang": lang,
        })

    # حالة ٢: الأفضل أبعد من LOW_CONFIDENCE_MAX → فشل تام
    if best_score > LOW_CONFIDENCE_MAX:
        print(f"   ❌ المسافة {best_score:.2f} > {LOW_CONFIDENCE_MAX} (لا يوجد تطابق منطقي)")
        return jsonify({
            "found": False,
            "text": M["image_not_recognized"],
            "items": [], "confidence": 0.0,
            "distance": round(best_score, 2), "lang": lang,
        })

    # حالة ٣: ثقة منخفضة → نعرض أفضل ٣ احتمالات
    if best_score > MEDIUM_CONFIDENCE_MAX:
        print(f"   🤷 ثقة منخفضة ({MEDIUM_CONFIDENCE_MAX} < {best_score:.2f} ≤ {LOW_CONFIDENCE_MAX}) — نعرض أفضل ٣")
        # نأخذ أفضل ٣ احتمالات
        top_3_items = [sanitize_item(item, lang=lang) for item, score, _ in all_scores[:3]]
        # نزيل التكرار (لو نفس العنصر ظهر مرتين)
        seen_ids = set()
        unique_top_3 = []
        for item in top_3_items:
            if item['id'] not in seen_ids:
                seen_ids.add(item['id'])
                unique_top_3.append(item)
        confidence = max(0.0, 1.0 - (best_score / 256.0))
        return jsonify({
            "found": True,
            "text": M["image_suggestions"],
            "items": unique_top_3,
            "confidence": round(confidence, 3),
            "confidence_level": "low",
            "distance": round(best_score, 2),
            "lang": lang,
        })

    # حالات ٤ و٥: تطابق بثقة عالية أو متوسطة
    clean_top = sanitize_item(best_item, lang=lang)
    confidence = max(0.0, 1.0 - (best_score / 256.0))

    if best_score <= HIGH_CONFIDENCE_MAX:
        # ثقة عالية ✨ — نعرض النتيجة مباشرة بدون تردد
        print(f"   ✨ ثقة عالية ({best_score:.2f} ≤ {HIGH_CONFIDENCE_MAX})")
        text = M["image_recognized"].format(name=clean_top["name"])
        confidence_level = "high"
    else:
        # ثقة متوسطة 🤔 — نسأل المستخدم لو هذا اللي يقصد
        print(f"   🤔 ثقة متوسطة ({HIGH_CONFIDENCE_MAX} < {best_score:.2f} ≤ {MEDIUM_CONFIDENCE_MAX})")
        text = M["image_maybe"].format(name=clean_top["name"])
        confidence_level = "medium"

    return jsonify({
        "found": True,
        "text": text,
        "items": [clean_top],
        "confidence": round(confidence, 3),
        "confidence_level": confidence_level,  # "high"، "medium"، أو "low"
        "distance": round(best_score, 2),
        "lang": lang,
    })


# ═══════════════════════════════════════════════════════════════
# API: قائمة العناصر كاملة (للواجهة الأمامية)
# ═══════════════════════════════════════════════════════════════

@app.route("/api/items")
def list_items():
    """يُرجع كل العناصر باللغة المطلوبة (بدون keywords)"""
    lang = "en" if (request.args.get("lang", "ar").lower() == "en") else "ar"
    return jsonify({
        "lang": lang,
        "count": len(ITEMS),
        "items": [sanitize_item(i, lang=lang) for i in ITEMS],
    })


# ═══════════════════════════════════════════════════════════════
# API: معلومات عن النموذج (للعرض)
# ═══════════════════════════════════════════════════════════════

@app.route("/api/info")
def info():
    return jsonify({
        "model_text": "TF-IDF + Cosine Similarity",
        "model_image": "Multi-Hash Ensemble (pHash + dHash + aHash + wHash)",
        "image_hash_weights": HASH_WEIGHTS,
        "library": "scikit-learn + Pillow + imagehash",
        "items_indexed": len(ITEMS),
        "images_indexed": len(IMAGE_HASHES),
        "hashes_per_image": 4,
        "vocabulary_size": guide.matrix.shape[1],
        "ngram_range": "(1, 2)",
        "languages_supported": ["ar", "en"],
        "preprocessing": [
            "Arabic normalization (ا، ي، ة)",
            "Diacritics removal (التشكيل)",
            "Stop words removal (AR + EN)",
            "Light prefix stemming (ال، وال، بال)",
        ],
    })


# ═══════════════════════════════════════════════════════════════
# تشغيل الخادم
# ═══════════════════════════════════════════════════════════════

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))

    print("\n" + "═" * 60)
    print("  🏛️  خادم متحف السرايا الحمراء (النسخة المحدّثة)")
    print("═" * 60)
    print(f"  📡 الموقع:                http://localhost:{port}")
    print(f"  🤖 API الأسئلة:          http://localhost:{port}/api/ask")
    print(f"  🖼️  API التعرف على الصور: http://localhost:{port}/api/identify-image")
    print(f"  ℹ️   معلومات النموذج:     http://localhost:{port}/api/info")
    print("═" * 60 + "\n")

    app.run(host="0.0.0.0", port=port, debug=False)
