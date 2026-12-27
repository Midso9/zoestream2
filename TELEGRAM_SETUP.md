# ZoeStream Telegram

## Ce qui est prêt dans le site

- Mini-app mobile à `https://zoestream.online/telegram`, avec les offres actives, la sélection d’accueil, l’espace client et le support.
- Accès rapides Telegram via `/start`, `/offers`, `/support` et `/help` une fois le bot configuré.
- Éditeur admin à `/admin/telegram` pour publier une promo, une actualité ou une annonce avec un bouton qui ouvre la mini-app.
- Bouton de menu du bot configuré automatiquement depuis le panel admin.

## Créer le bot et le canal

1. Dans Telegram, ouvre [@BotFather](https://t.me/BotFather), envoie `/newbot`, puis crée un bot nommé `ZoeStream | Officiel`. Choisis un nom d’utilisateur disponible qui finit par `bot`, par exemple `ZoeStreamActusBot`.
2. Crée un canal public nommé `ZoeStream | Actus & offres` et choisis un identifiant public simple, par exemple `ZoeStreamActus`.
3. Ajoute le bot au canal comme administrateur avec l’autorisation de publier des messages.
4. Dans Vercel > Settings > Environment Variables, ajoute :
   - `TELEGRAM_BOT_TOKEN` : le token obtenu avec BotFather.
   - `TELEGRAM_CHAT_ID` : `@identifiant_public_du_canal` ou l’identifiant numérique du groupe.
   - `TELEGRAM_BOT_USERNAME` : le nom du bot sans `@`.
   - `TELEGRAM_WEBHOOK_SECRET` : une valeur aléatoire composée de lettres, chiffres, `_` ou `-`.
5. Redéploie le site, connecte-toi au panel puis ouvre `/admin/telegram` et clique sur « Connecter la mini-app au bot ».
6. Dans BotFather, configure la Main Mini App sur `https://zoestream.online/telegram` pour afficher le bouton de lancement sur le profil du bot.

Le token reste une variable Vercel côté serveur; ne le colle pas dans une conversation ni dans un champ du site.

## Usage

Dans `/admin/telegram`, choisis le type de publication, écris le titre et le message, sélectionne le bouton d’action et publie. Le bot envoie le post au canal configuré. Le bouton peut ouvrir les offres, la sélection du moment ou le support dans la mini-app.

La mini-app n’utilise pas le nom Telegram comme preuve d’identité. Pour voir ses commandes ou envoyer un ticket, le client se connecte à son compte ZoeStream.
