// PhoneBox interface translations for the Surface Duo two-screen mode (Settings › Display, and the hinge line in the overview). See
// docs/DEVELOPMENT.md for the locale checks. Merged deeply into the other packs like the other locale-zz-*.js files: a plain top-level
// assign would replace whole language entries (check-release.py parses the literal below).
function pbDuoMerge(prev, extra) {
  const next = { ...prev };
  for (const [lang, pack] of Object.entries(extra)) {
    const old = next[lang] || {};
    next[lang] = {
      ...old,
      ...(pack.strings && { strings: { ...old.strings, ...pack.strings } }),
      ...(pack.catalog && { catalog: { ...old.catalog, ...pack.catalog } }),
    };
  }
  return next;
}
window.PhoneBoxLocaleData = Object.assign(pbDuoMerge(window.PhoneBoxLocaleData || {}, {
  "en": {
    "strings": {
      "s.display.duo": "Two-screen devices (Surface Duo)",
      "s.display.duoLayout": "Layout",
      "s.display.duoLayout.pages": "Two pages side by side",
      "s.display.duoLayout.off": "One wide screen (off)",
      "s.display.duoPin": "Pin a screen",
      "s.display.duoPin.none": "Nothing pinned",
      "s.display.duoPinSide": "Pinned screen",
      "s.display.duoPinSide.start": "Left or top",
      "s.display.duoPinSide.end": "Right or bottom",
      "s.display.duoHint": "Applies only while the panel spans both screens of a device with a hinge. On such a device the panel follows the device's rotation unless the layout is off.",
      "panel.hingeSource": "Hinge: {source} {rect}",
      "panel.hingeNone": "Hinge: none (last: {source})"
    }
  },
  "tr": {
    "strings": {
      "s.display.duo": "İki ekranlı cihazlar (Surface Duo)",
      "s.display.duoLayout": "Düzen",
      "s.display.duoLayout.pages": "Yan yana iki sayfa",
      "s.display.duoLayout.off": "Tek geniş ekran (kapalı)",
      "s.display.duoPin": "Bir ekranı sabitle",
      "s.display.duoPin.none": "Hiçbir şey sabitlenmedi",
      "s.display.duoPinSide": "Sabitlenen ekran",
      "s.display.duoPinSide.start": "Sol veya üst",
      "s.display.duoPinSide.end": "Sağ veya alt",
      "s.display.duoHint": "Yalnızca panel, menteşeli bir cihazın iki ekranına birden yayıldığında geçerlidir. Böyle bir cihazda, düzen kapalı değilse panel cihazın dönüşünü izler.",
      "panel.hingeSource": "Menteşe: {source} {rect}",
      "panel.hingeNone": "Menteşe: yok (son: {source})"
    }
  },
  "de": {
    "strings": {
      "s.display.duo": "Geräte mit zwei Bildschirmen (Surface Duo)",
      "s.display.duoLayout": "Layout",
      "s.display.duoLayout.pages": "Zwei Seiten nebeneinander",
      "s.display.duoLayout.off": "Ein breiter Bildschirm (aus)",
      "s.display.duoPin": "Einen Bildschirm fixieren",
      "s.display.duoPin.none": "Nichts fixiert",
      "s.display.duoPinSide": "Fixierter Bildschirm",
      "s.display.duoPinSide.start": "Links oder oben",
      "s.display.duoPinSide.end": "Rechts oder unten",
      "s.display.duoHint": "Gilt nur, solange das Panel beide Bildschirme eines Geräts mit Scharnier überspannt. Auf einem solchen Gerät folgt das Panel der Drehung des Geräts, außer das Layout ist aus.",
      "panel.hingeSource": "Scharnier: {source} {rect}",
      "panel.hingeNone": "Scharnier: keins (zuletzt: {source})"
    }
  },
  "fr": {
    "strings": {
      "s.display.duo": "Appareils à deux écrans (Surface Duo)",
      "s.display.duoLayout": "Disposition",
      "s.display.duoLayout.pages": "Deux pages côte à côte",
      "s.display.duoLayout.off": "Un seul grand écran (désactivé)",
      "s.display.duoPin": "Épingler un écran",
      "s.display.duoPin.none": "Rien d'épinglé",
      "s.display.duoPinSide": "Écran épinglé",
      "s.display.duoPinSide.start": "Gauche ou haut",
      "s.display.duoPinSide.end": "Droite ou bas",
      "s.display.duoHint": "S'applique uniquement lorsque le panneau s'étend sur les deux écrans d'un appareil à charnière. Sur un tel appareil, le panneau suit la rotation de l'appareil, sauf si la disposition est désactivée.",
      "panel.hingeSource": "Charnière : {source} {rect}",
      "panel.hingeNone": "Charnière : aucune (dernière : {source})"
    }
  },
  "es": {
    "strings": {
      "s.display.duo": "Dispositivos de dos pantallas (Surface Duo)",
      "s.display.duoLayout": "Disposición",
      "s.display.duoLayout.pages": "Dos páginas una al lado de otra",
      "s.display.duoLayout.off": "Una pantalla ancha (desactivado)",
      "s.display.duoPin": "Fijar una pantalla",
      "s.display.duoPin.none": "Nada fijado",
      "s.display.duoPinSide": "Pantalla fijada",
      "s.display.duoPinSide.start": "Izquierda o arriba",
      "s.display.duoPinSide.end": "Derecha o abajo",
      "s.display.duoHint": "Solo se aplica mientras el panel abarca las dos pantallas de un dispositivo con bisagra. En un dispositivo así, el panel sigue la rotación del dispositivo, salvo que la disposición esté desactivada.",
      "panel.hingeSource": "Bisagra: {source} {rect}",
      "panel.hingeNone": "Bisagra: ninguna (última: {source})"
    }
  },
  "it": {
    "strings": {
      "s.display.duo": "Dispositivi a due schermi (Surface Duo)",
      "s.display.duoLayout": "Disposizione",
      "s.display.duoLayout.pages": "Due pagine affiancate",
      "s.display.duoLayout.off": "Un unico schermo ampio (disattivato)",
      "s.display.duoPin": "Fissa uno schermo",
      "s.display.duoPin.none": "Niente fissato",
      "s.display.duoPinSide": "Schermo fissato",
      "s.display.duoPinSide.start": "Sinistra o alto",
      "s.display.duoPinSide.end": "Destra o basso",
      "s.display.duoHint": "Vale solo mentre il pannello occupa entrambi gli schermi di un dispositivo con cerniera. Su un dispositivo del genere il pannello segue la rotazione del dispositivo, a meno che la disposizione sia disattivata.",
      "panel.hingeSource": "Cerniera: {source} {rect}",
      "panel.hingeNone": "Cerniera: nessuna (ultima: {source})"
    }
  },
  "pt": {
    "strings": {
      "s.display.duo": "Dispositivos de dois ecrãs (Surface Duo)",
      "s.display.duoLayout": "Disposição",
      "s.display.duoLayout.pages": "Duas páginas lado a lado",
      "s.display.duoLayout.off": "Um ecrã largo (desativado)",
      "s.display.duoPin": "Fixar um ecrã",
      "s.display.duoPin.none": "Nada fixado",
      "s.display.duoPinSide": "Ecrã fixado",
      "s.display.duoPinSide.start": "Esquerda ou cima",
      "s.display.duoPinSide.end": "Direita ou baixo",
      "s.display.duoHint": "Aplica-se apenas enquanto o painel ocupa os dois ecrãs de um dispositivo com dobradiça. Num dispositivo assim, o painel segue a rotação do dispositivo, a não ser que a disposição esteja desativada.",
      "panel.hingeSource": "Dobradiça: {source} {rect}",
      "panel.hingeNone": "Dobradiça: nenhuma (última: {source})"
    }
  },
  "pt-BR": {
    "strings": {
      "s.display.duo": "Dispositivos de duas telas (Surface Duo)",
      "s.display.duoLayout": "Layout",
      "s.display.duoLayout.pages": "Duas páginas lado a lado",
      "s.display.duoLayout.off": "Uma tela larga (desativado)",
      "s.display.duoPin": "Fixar uma tela",
      "s.display.duoPin.none": "Nada fixado",
      "s.display.duoPinSide": "Tela fixada",
      "s.display.duoPinSide.start": "Esquerda ou em cima",
      "s.display.duoPinSide.end": "Direita ou embaixo",
      "s.display.duoHint": "Vale apenas enquanto o painel ocupa as duas telas de um dispositivo com dobradiça. Em um dispositivo assim, o painel acompanha a rotação do dispositivo, a menos que o layout esteja desativado.",
      "panel.hingeSource": "Dobradiça: {source} {rect}",
      "panel.hingeNone": "Dobradiça: nenhuma (última: {source})"
    }
  },
  "ro": {
    "strings": {
      "s.display.duo": "Dispozitive cu două ecrane (Surface Duo)",
      "s.display.duoLayout": "Aspect",
      "s.display.duoLayout.pages": "Două pagini alăturate",
      "s.display.duoLayout.off": "Un singur ecran lat (dezactivat)",
      "s.display.duoPin": "Fixează un ecran",
      "s.display.duoPin.none": "Nimic fixat",
      "s.display.duoPinSide": "Ecran fixat",
      "s.display.duoPinSide.start": "Stânga sau sus",
      "s.display.duoPinSide.end": "Dreapta sau jos",
      "s.display.duoHint": "Se aplică doar cât timp panoul se întinde pe ambele ecrane ale unui dispozitiv cu balama. Pe un astfel de dispozitiv, panoul urmează rotirea dispozitivului, dacă aspectul nu este dezactivat.",
      "panel.hingeSource": "Balama: {source} {rect}",
      "panel.hingeNone": "Balama: niciuna (ultima: {source})"
    }
  },
  "nl": {
    "strings": {
      "s.display.duo": "Apparaten met twee schermen (Surface Duo)",
      "s.display.duoLayout": "Indeling",
      "s.display.duoLayout.pages": "Twee pagina's naast elkaar",
      "s.display.duoLayout.off": "Eén breed scherm (uit)",
      "s.display.duoPin": "Een scherm vastzetten",
      "s.display.duoPin.none": "Niets vastgezet",
      "s.display.duoPinSide": "Vastgezet scherm",
      "s.display.duoPinSide.start": "Links of boven",
      "s.display.duoPinSide.end": "Rechts of onder",
      "s.display.duoHint": "Geldt alleen zolang het paneel beide schermen van een apparaat met scharnier beslaat. Op zo'n apparaat volgt het paneel de draaiing van het apparaat, tenzij de indeling uit staat.",
      "panel.hingeSource": "Scharnier: {source} {rect}",
      "panel.hingeNone": "Scharnier: geen (laatst: {source})"
    }
  },
  "pl": {
    "strings": {
      "s.display.duo": "Urządzenia z dwoma ekranami (Surface Duo)",
      "s.display.duoLayout": "Układ",
      "s.display.duoLayout.pages": "Dwie strony obok siebie",
      "s.display.duoLayout.off": "Jeden szeroki ekran (wyłączone)",
      "s.display.duoPin": "Przypnij ekran",
      "s.display.duoPin.none": "Nic nie przypięto",
      "s.display.duoPinSide": "Przypięty ekran",
      "s.display.duoPinSide.start": "Lewy lub górny",
      "s.display.duoPinSide.end": "Prawy lub dolny",
      "s.display.duoHint": "Działa tylko wtedy, gdy panel obejmuje oba ekrany urządzenia z zawiasem. Na takim urządzeniu panel podąża za obrotem urządzenia, chyba że układ jest wyłączony.",
      "panel.hingeSource": "Zawias: {source} {rect}",
      "panel.hingeNone": "Zawias: brak (ostatnio: {source})"
    }
  },
  "ru": {
    "strings": {
      "s.display.duo": "Устройства с двумя экранами (Surface Duo)",
      "s.display.duoLayout": "Макет",
      "s.display.duoLayout.pages": "Две страницы рядом",
      "s.display.duoLayout.off": "Один широкий экран (выкл.)",
      "s.display.duoPin": "Закрепить экран",
      "s.display.duoPin.none": "Ничего не закреплено",
      "s.display.duoPinSide": "Закреплённый экран",
      "s.display.duoPinSide.start": "Левый или верхний",
      "s.display.duoPinSide.end": "Правый или нижний",
      "s.display.duoHint": "Действует, только пока панель занимает оба экрана устройства с шарниром. На таком устройстве панель следует за поворотом устройства, если макет не выключен.",
      "panel.hingeSource": "Шарнир: {source} {rect}",
      "panel.hingeNone": "Шарнир: нет (последний: {source})"
    }
  },
  "el": {
    "strings": {
      "s.display.duo": "Συσκευές με δύο οθόνες (Surface Duo)",
      "s.display.duoLayout": "Διάταξη",
      "s.display.duoLayout.pages": "Δύο σελίδες δίπλα δίπλα",
      "s.display.duoLayout.off": "Μία πλατιά οθόνη (ανενεργό)",
      "s.display.duoPin": "Καρφίτσωμα οθόνης",
      "s.display.duoPin.none": "Τίποτα καρφιτσωμένο",
      "s.display.duoPinSide": "Καρφιτσωμένη οθόνη",
      "s.display.duoPinSide.start": "Αριστερά ή πάνω",
      "s.display.duoPinSide.end": "Δεξιά ή κάτω",
      "s.display.duoHint": "Ισχύει μόνο όσο ο πίνακας απλώνεται και στις δύο οθόνες μιας συσκευής με μεντεσέ. Σε μια τέτοια συσκευή ο πίνακας ακολουθεί την περιστροφή της συσκευής, εκτός αν η διάταξη είναι ανενεργή.",
      "panel.hingeSource": "Μεντεσές: {source} {rect}",
      "panel.hingeNone": "Μεντεσές: κανένας (τελευταίος: {source})"
    }
  },
  "vi": {
    "strings": {
      "s.display.duo": "Thiết bị hai màn hình (Surface Duo)",
      "s.display.duoLayout": "Bố cục",
      "s.display.duoLayout.pages": "Hai trang cạnh nhau",
      "s.display.duoLayout.off": "Một màn hình rộng (tắt)",
      "s.display.duoPin": "Ghim một màn hình",
      "s.display.duoPin.none": "Chưa ghim gì",
      "s.display.duoPinSide": "Màn hình được ghim",
      "s.display.duoPinSide.start": "Trái hoặc trên",
      "s.display.duoPinSide.end": "Phải hoặc dưới",
      "s.display.duoHint": "Chỉ áp dụng khi bảng điều khiển trải rộng trên cả hai màn hình của thiết bị có bản lề. Trên thiết bị như vậy, bảng điều khiển xoay theo thiết bị, trừ khi bố cục bị tắt.",
      "panel.hingeSource": "Bản lề: {source} {rect}",
      "panel.hingeNone": "Bản lề: không có (lần cuối: {source})"
    }
  },
  "zh": {
    "strings": {
      "s.display.duo": "双屏设备（Surface Duo）",
      "s.display.duoLayout": "布局",
      "s.display.duoLayout.pages": "两页并排",
      "s.display.duoLayout.off": "单个宽屏（关闭）",
      "s.display.duoPin": "固定一个屏幕",
      "s.display.duoPin.none": "未固定任何页面",
      "s.display.duoPinSide": "固定的屏幕",
      "s.display.duoPinSide.start": "左侧或上方",
      "s.display.duoPinSide.end": "右侧或下方",
      "s.display.duoHint": "仅在面板横跨带铰链设备的两块屏幕时生效。在这类设备上，除非关闭此布局，否则面板会跟随设备旋转。",
      "panel.hingeSource": "铰链：{source} {rect}",
      "panel.hingeNone": "铰链：无（上次：{source}）"
    }
  },
  "ja": {
    "strings": {
      "s.display.duo": "2画面デバイス（Surface Duo）",
      "s.display.duoLayout": "レイアウト",
      "s.display.duoLayout.pages": "2ページを横に並べる",
      "s.display.duoLayout.off": "1つの広い画面（オフ）",
      "s.display.duoPin": "画面を固定する",
      "s.display.duoPin.none": "固定なし",
      "s.display.duoPinSide": "固定する画面",
      "s.display.duoPinSide.start": "左または上",
      "s.display.duoPinSide.end": "右または下",
      "s.display.duoHint": "パネルがヒンジ付きデバイスの両方の画面にまたがっている間だけ適用されます。そのようなデバイスでは、レイアウトがオフでない限り、パネルはデバイスの回転に従います。",
      "panel.hingeSource": "ヒンジ：{source} {rect}",
      "panel.hingeNone": "ヒンジ：なし（前回：{source}）"
    }
  },
  "ko": {
    "strings": {
      "s.display.duo": "두 화면 기기(Surface Duo)",
      "s.display.duoLayout": "레이아웃",
      "s.display.duoLayout.pages": "두 페이지를 나란히",
      "s.display.duoLayout.off": "넓은 화면 하나(끔)",
      "s.display.duoPin": "화면 고정",
      "s.display.duoPin.none": "고정 안 함",
      "s.display.duoPinSide": "고정할 화면",
      "s.display.duoPinSide.start": "왼쪽 또는 위",
      "s.display.duoPinSide.end": "오른쪽 또는 아래",
      "s.display.duoHint": "패널이 힌지가 있는 기기의 두 화면에 걸쳐 있을 때만 적용됩니다. 이런 기기에서는 레이아웃을 끄지 않는 한 패널이 기기의 회전을 따릅니다.",
      "panel.hingeSource": "힌지: {source} {rect}",
      "panel.hingeNone": "힌지: 없음 (마지막: {source})"
    }
  },
  "id": {
    "strings": {
      "s.display.duo": "Perangkat dua layar (Surface Duo)",
      "s.display.duoLayout": "Tata letak",
      "s.display.duoLayout.pages": "Dua halaman berdampingan",
      "s.display.duoLayout.off": "Satu layar lebar (nonaktif)",
      "s.display.duoPin": "Sematkan satu layar",
      "s.display.duoPin.none": "Tidak ada yang disematkan",
      "s.display.duoPinSide": "Layar yang disematkan",
      "s.display.duoPinSide.start": "Kiri atau atas",
      "s.display.duoPinSide.end": "Kanan atau bawah",
      "s.display.duoHint": "Hanya berlaku saat panel membentang di kedua layar perangkat berengsel. Di perangkat seperti itu, panel mengikuti rotasi perangkat kecuali tata letaknya nonaktif.",
      "panel.hingeSource": "Engsel: {source} {rect}",
      "panel.hingeNone": "Engsel: tidak ada (terakhir: {source})"
    }
  },
  "th": {
    "strings": {
      "s.display.duo": "อุปกรณ์สองหน้าจอ (Surface Duo)",
      "s.display.duoLayout": "เลย์เอาต์",
      "s.display.duoLayout.pages": "สองหน้าเคียงกัน",
      "s.display.duoLayout.off": "หน้าจอกว้างหนึ่งจอ (ปิด)",
      "s.display.duoPin": "ปักหมุดหนึ่งหน้าจอ",
      "s.display.duoPin.none": "ไม่ได้ปักหมุดอะไร",
      "s.display.duoPinSide": "หน้าจอที่ปักหมุด",
      "s.display.duoPinSide.start": "ซ้ายหรือบน",
      "s.display.duoPinSide.end": "ขวาหรือล่าง",
      "s.display.duoHint": "ใช้เฉพาะตอนที่แผงขยายคร่อมทั้งสองหน้าจอของอุปกรณ์ที่มีบานพับ บนอุปกรณ์แบบนี้ แผงจะหมุนตามอุปกรณ์ เว้นแต่จะปิดเลย์เอาต์ไว้",
      "panel.hingeSource": "บานพับ: {source} {rect}",
      "panel.hingeNone": "บานพับ: ไม่มี (ล่าสุด: {source})"
    }
  },
  "uk": {
    "strings": {
      "s.display.duo": "Пристрої з двома екранами (Surface Duo)",
      "s.display.duoLayout": "Макет",
      "s.display.duoLayout.pages": "Дві сторінки поруч",
      "s.display.duoLayout.off": "Один широкий екран (вимк.)",
      "s.display.duoPin": "Закріпити екран",
      "s.display.duoPin.none": "Нічого не закріплено",
      "s.display.duoPinSide": "Закріплений екран",
      "s.display.duoPinSide.start": "Лівий або верхній",
      "s.display.duoPinSide.end": "Правий або нижній",
      "s.display.duoHint": "Діє, лише поки панель займає обидва екрани пристрою з шарніром. На такому пристрої панель слідує за поворотом пристрою, якщо макет не вимкнено.",
      "panel.hingeSource": "Шарнір: {source} {rect}",
      "panel.hingeNone": "Шарнір: немає (останній: {source})"
    }
  },
  "hi": {
    "strings": {
      "s.display.duo": "दो स्क्रीन वाले डिवाइस (Surface Duo)",
      "s.display.duoLayout": "लेआउट",
      "s.display.duoLayout.pages": "दो पेज साथ-साथ",
      "s.display.duoLayout.off": "एक चौड़ी स्क्रीन (बंद)",
      "s.display.duoPin": "एक स्क्रीन पिन करें",
      "s.display.duoPin.none": "कुछ भी पिन नहीं है",
      "s.display.duoPinSide": "पिन की गई स्क्रीन",
      "s.display.duoPinSide.start": "बाएँ या ऊपर",
      "s.display.duoPinSide.end": "दाएँ या नीचे",
      "s.display.duoHint": "यह तभी लागू होता है जब पैनल कब्ज़े वाले डिवाइस की दोनों स्क्रीन पर फैला हो। ऐसे डिवाइस पर लेआउट बंद न हो तो पैनल डिवाइस के घूमने के साथ घूमता है।",
      "panel.hingeSource": "कब्ज़ा: {source} {rect}",
      "panel.hingeNone": "कब्ज़ा: कोई नहीं (पिछला: {source})"
    }
  },
  "cs": {
    "strings": {
      "s.display.duo": "Zařízení se dvěma displeji (Surface Duo)",
      "s.display.duoLayout": "Rozvržení",
      "s.display.duoLayout.pages": "Dvě stránky vedle sebe",
      "s.display.duoLayout.off": "Jeden široký displej (vypnuto)",
      "s.display.duoPin": "Připnout displej",
      "s.display.duoPin.none": "Nic není připnuto",
      "s.display.duoPinSide": "Připnutý displej",
      "s.display.duoPinSide.start": "Vlevo nebo nahoře",
      "s.display.duoPinSide.end": "Vpravo nebo dole",
      "s.display.duoHint": "Platí jen tehdy, když panel zabírá oba displeje zařízení s pantem. Na takovém zařízení panel sleduje otočení zařízení, pokud není rozvržení vypnuto.",
      "panel.hingeSource": "Pant: {source} {rect}",
      "panel.hingeNone": "Pant: žádný (naposledy: {source})"
    }
  },
  "ar": {
    "strings": {
      "s.display.duo": "الأجهزة ذات الشاشتين (Surface Duo)",
      "s.display.duoLayout": "التخطيط",
      "s.display.duoLayout.pages": "صفحتان جنبًا إلى جنب",
      "s.display.duoLayout.off": "شاشة عريضة واحدة (إيقاف)",
      "s.display.duoPin": "تثبيت شاشة",
      "s.display.duoPin.none": "لا شيء مثبّت",
      "s.display.duoPinSide": "الشاشة المثبّتة",
      "s.display.duoPinSide.start": "اليسار أو الأعلى",
      "s.display.duoPinSide.end": "اليمين أو الأسفل",
      "s.display.duoHint": "ينطبق فقط عندما تمتد اللوحة على شاشتي جهاز ذي مفصلة. على مثل هذا الجهاز تتبع اللوحة دوران الجهاز ما لم يكن التخطيط متوقفًا.",
      "panel.hingeSource": "المفصلة: {source} {rect}",
      "panel.hingeNone": "المفصلة: لا شيء (الأخير: {source})"
    }
  },
  "zh-Hant": {
    "strings": {
      "s.display.duo": "雙螢幕裝置（Surface Duo）",
      "s.display.duoLayout": "版面配置",
      "s.display.duoLayout.pages": "兩頁並排",
      "s.display.duoLayout.off": "單一寬螢幕（關閉）",
      "s.display.duoPin": "固定一個螢幕",
      "s.display.duoPin.none": "未固定任何頁面",
      "s.display.duoPinSide": "固定的螢幕",
      "s.display.duoPinSide.start": "左側或上方",
      "s.display.duoPinSide.end": "右側或下方",
      "s.display.duoHint": "僅在面板橫跨具鉸鏈裝置的兩個螢幕時生效。在這類裝置上，除非關閉此版面配置，否則面板會跟隨裝置旋轉。",
      "panel.hingeSource": "鉸鏈：{source} {rect}",
      "panel.hingeNone": "鉸鏈：無（上次：{source}）"
    }
  }
}));
