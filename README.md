# GMasterSMP Bot & Plugin — დაყენების სახელმძღვანელო

## 📋 საჭირო პროგრამები
- [Node.js 20+](https://nodejs.org) — Discord Bot-ისთვის
- [Java 21+](https://adoptium.net) — Plugin build-ისთვის
- [Maven](https://maven.apache.org/download.cgi) — Plugin compile-ისთვის
- [Paper 1.21.x](https://papermc.io/downloads/paper) — Minecraft Server

---

## 🤖 Discord Bot დაყენება

### ნაბიჯი 1 — Bot შექმნა
1. გადადი https://discord.com/developers/applications
2. დააჭირე **New Application** → სახელი: `GMasterSMP`
3. მარცხნივ **Bot** → **Add Bot**
4. **Reset Token** → დააკოპირე token
5. ჩართე **Privileged Gateway Intents**:
   - ✅ Server Members Intent
   - ✅ Message Content Intent

### ნაბიჯი 2 — Bot Invite
1. **OAuth2** → **URL Generator**
2. Scopes: `bot`
3. Bot Permissions: `Administrator`
4. გახსენი ლინკი და დაამატე შენს სერვერზე

### ნაბიჯი 3 — Bot გაშვება
1. გახსენი `GMasterBot/config.json`
2. ჩასვი შენი Token:
   ```json
   {
     "token": "MTUwMTg4NjE1OTU3ODQ2ODQxMw.GaFYgH.-n-_mq5b7LhVUtd5nQOYnRYInsv9E5fONQ7S38",
     "mcBridgePort": 25575,
     "mcChatPort": 25576
   }
   ```
3. VS Code-ში გახსენი Terminal (Ctrl+`) და გაუშვი:
   ```bash
   cd GMasterBot
   npm install
   node index.js
   ```

---

## 🧩 Minecraft Plugin Build

### ნაბიჯი 1 — Maven Install (Windows)
1. გადმოწერე Maven zip: https://maven.apache.org/download.cgi
2. გახსენი zip → `apache-maven-3.x.x` ფოლდერი → `C:\` ში ჩასვი
3. System Environment Variables → Path → დაამატე: `C:\apache-maven-3.x.x\bin`

### ნაბიჯი 2 — Build Plugin
VS Code Terminal-ში:
```bash
cd GMasterPlugin
mvn clean package
```
JAR ფაილი გამოვა: `target/GMasterBridge-1.0.0.jar`

### ნაბიჯი 3 — Plugin დაყენება
1. `GMasterBridge-1.0.0.jar` გადაიტანე შენი Paper სერვერის `plugins/` ფოლდერში
2. სერვერი გაუშვი/გადაარტყი

---

## 💬 კომანდების გამოყენება

### MC კომანდები (Discord-იდან სერვერზე)
```
;MC-CMD stop              → სერვერი გაჩერდება
;MC-CMD kick Steve        → სტივ გაიკიკება
;MC-CMD give Steve diamond 64
;MC-CMD broadcast გამარჯობა!
```

### Discord კომანდები
```
;DC-CMD ban Username           → Discord-იდან ბანი
;DC-CMD mute Username 10m      → 10 წუთი მიუთი
;DC-CMD mute Username 2h       → 2 საათი მიუთი
;DC-CMD mute Username 7d       → 7 დღე მიუთი
;DC-CMD welcome bot here       → Welcome ჩანელი (ამ ჩანელში)
;DC-CMD mc-msg here            → MC Chat ჩანელი (ამ ჩანელში)
;DC-CMD ticket here            → Ticket სისტემა (ამ ჩანელში)
;DC-CMD ticket MODERATOR       → MODERATOR როლს ტიკეტის წვდომა
;DC-CMD ticket HELPER          → HELPER როლს ტიკეტის წვდომა
```

### დრო ფორმატი (mute-ისთვის)
| ფორმატი | მნიშვნელობა |
|---------|-------------|
| `10s`   | 10 წამი     |
| `10m`   | 10 წუთი     |
| `10h`   | 10 საათი    |
| `10d`   | 10 დღე      |
| `10y`   | 10 წელი*    |

*Discord timeout მაქსიმუმი 28 დღეა, მეტი ავტომატურად 28 დღე გახდება.

---

## ❓ შეცდომები

**`Cannot find module 'discord.js'`**
```bash
npm install
```

**`mvn: command not found`**
Maven-ი სწორად არ დაამატე PATH-ში, ზემოთ ნაბიჯი გაიმეორე.

**Bot არ პასუხობს**
- Token სწორია?
- Message Content Intent ჩართულია?
- Bot სერვერზეა?
