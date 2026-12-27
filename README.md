# glass-reveal-effect

Ek landing page jisme marble ki statue 12 dhundhle glass panes ke peeche soyi hui hai. Mouse jis pane par jata hai, wahan se dhuan hat jata hai aur gold cracks aur neele crystal phool dikhte hain. Sab panes khulne par glass 3D me ud jata hai aur brand ka naam statue ke sir ke peeche aa jata hai.

Plain HTML, CSS aur JavaScript. Koi framework, library ya build step nahi.

| Hover karte waqt | Glass udne ke baad |
|---|---|
| ![Hover par panes khulte hue](images/preview-hover.jpg) | ![Naam statue ke peeche](images/preview-end.jpg) |

## Kaise chalayein

**VS Code me (recommended)**

1. VS Code me `File > Open Folder` se ye folder kholo.
2. Extensions me **Live Server** (Ritwick Dey) install karo.
3. `index.html` par right-click karo, phir **Open with Live Server**.

**Ya terminal se** (Python chahiye)

```bash
python -m http.server 5500
```

Phir browser me `http://localhost:5500` kholo.

> **`index.html` par seedha double-click mat karo.** Browser `file://` se images ko JavaScript me load nahi karne deta, isliye sirf photo dikhegi, effect nahi. Bina server ke dekhna ho to `standalone.html` par double-click karo. Usme sab kuch ek hi file me hai.

## Folder me kya hai

```
glass-reveal-effect/
├── index.html              page ka content (menu, headline, sections)
├── standalone.html         poori site ek file me, double-click se chalti hai
├── css/style.css           colours, fonts, layout, mobile
├── js/
│   ├── main.js             effect ka logic: panes, hover, animation, drawing
│   └── shaders.js          GLSL code: glass, dhuan, gold, roshni
├── images/
│   ├── asleep.webp         grey statue
│   ├── alive.webp          rangeen statue, grey wali se align ki hui
│   ├── mask.png            red = statue, green = phool
│   ├── preview-*.jpg       is README ki photos
│   └── original/           asli AI images
├── fonts/                  Cinzel aur Figtree, licence ke saath
└── tools/prepare_images.py original images se upar wali 3 files banata hai
```

## Ye kaise bana hai

### 1. Do images, ek hi pose

Pehle AI se grey statue banayi. Phir **usi image ko edit karwa kar** rangeen version banaya, taaki chehra apni jagah se na hile. Poora effect isi par tika hai: ek image ke upar doosri khulti hai.

<details>
<summary>Image prompts</summary>

**Asleep**

```
Photorealistic cinematic photo of an ancient marble statue bust of a young woman, front facing, perfectly centered, head and shoulders visible, eyes closed. She sits inside a shallow dusty stone alcove with cracked plaster walls. Fine cracks run across her face, neck and shoulders. Fully monochrome cold grey, flat dim light, thick dust, lifeless and abandoned mood. Empty wall space on the left and right of the head. Sharp focus, highly detailed stone texture, 85mm lens, straight-on camera, wide landscape 16:9. No text, no logo, no watermark, no people.
```

**Alive** (pehli image upload karke)

```
Edit this exact image. Keep the statue, face, pose, size, position, camera angle, framing and alcove exactly the same, do not move, rotate or resize anything. Only change this: glowing electric blue and gold crystal flowers burst out of the cracks and grow densely around the neck, shoulders and alcove walls. Gold light shines from inside the cracks on the face. The marble turns warm ivory. Rich cinematic colors, soft warm light, magical and alive mood. Keep the face clearly visible and not covered by flowers. Same 16:9 landscape size. No text, no logo, no watermark.
```

</details>

### 2. Align aur cutout (`tools/prepare_images.py`)

- **Align:** AI edit me thoda sa farak aa hi jata hai. OpenCV ka ECC alignment dono chehre ek jagah lata hai.
- **Cutout:** GrabCut statue ko background se alag karta hai. Isi wajah se naam uske **peeche** ja pata hai.
- **Phool:** blue aur gold colour se pehchane jate hain, taaki wo bhi naam ke aage rahein.

### 3. Voronoi panes

`main.js` me 12 points hain (`WIDE` laptop ke liye, `TALL` phone ke liye). Har jagah apne **sabse paas wale point** ki hoti hai. Isi baantne ko Voronoi diagram kehte hain, aur isi se tedhe, toote kaanch jaise tukde bante hain.

Code har pane ke liye poori screen se shuru karta hai aur baaki 11 points ke beech ki line par use kaatta jata hai. Hover pata karna bhi isi se aasan hai: mouse ke sabse paas wala point hi wo pane hai.

### 4. Glass aur reveal (`shaders.js`)

- **Dhundhlapan:** image ka chhota, blurry version (mipmap) dikhaya jata hai.
- **Refraction:** pane ke kinare par image thodi khisak jati hai, jaise mote kaanch me.
- **Dhuan:** noise pattern tay karta hai ki kaunsa pixel pehle khulega. Shuruaat wahin se hoti hai jahan mouse aaya.
- **Seams:** pane khulte hi beech ki lines grey se gold ho jati hain. Idea Japanese *kintsugi* se hai, jisme toote bartan sone se jode jate hain.

### 5. Glass ka udna

12 panes khulte hi har pane apni alag direction me ghoomta hua camera ki taraf aata hai aur gayab ho jata hai. Phir naam aata hai: neeche picture, uske upar naam, aur mask se statue aur phool sabse aage.

### 6. WebGL na ho to

Kuch browsers aur app previews me WebGL band hota hai. Tab `draw2()` wahi scene normal 2D canvas par banata hai. Computer slow ho to site pehle quality kam karti hai, phir 2D par chali jati hai.

`prefers-reduced-motion` on ho to glass udne ke bajaye bas fade hota hai.

## Apna kaise banayein

| Kya badalna hai | Kahan |
|---|---|
| Sir ke peeche ka naam | `js/main.js` me `NAME=['AU','REA']` (left aur right ke do hisse) |
| Menu ka naam, headline, sections | `index.html` |
| Email | `index.html` me `hello@aurea.example` (do jagah) |
| Colours | `css/style.css` me sabse upar `:root` |
| Panes ki shape | `js/main.js` me `WIDE` aur `TALL` (x, y ke jode, 0 se 1) |
| Pane khulne ki speed | `js/main.js` me `1.25` (seconds) |
| Statue | `images/original/` me nayi images, phir `tools/prepare_images.py` ke points badlo |

"Aurea" ek sample brand hai aur uska email asli nahi hai. Public karne se pehle dono badlo.

`standalone.html` alag file hai: baaki files me kiya gaya badlav usme apne aap nahi aata.

**Tip:** glass ud jane ke baad menu me brand ke naam par click karo, glass wapas band ho jata hai.

## Apne computer par lena

```bash
git clone https://github.com/sanjeet-saini/glass-reveal-effect.git
```

**Free live link (GitHub Pages):** repository me `Settings > Pages` kholo, Branch me `main` aur `/ (root)` chuno, Save karo. Thodi der me site yahan milegi: `https://sanjeet-saini.github.io/glass-reveal-effect/`

## Credits

- Glass reveal ka idea [@studio.putto](https://www.instagram.com/reel/DhQnqYbqi-B/) ke "DORMANT" concept se prerit hai. Code, images aur design alag se banaye gaye hain.
- Statue ki images AI se bani hain.
- Code Claude ki madad se likha gaya hai.
- Fonts: [Cinzel](https://github.com/NDISCOVER/Cinzel) aur Figtree, dono SIL Open Font License 1.1.
