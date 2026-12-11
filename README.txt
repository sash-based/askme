ASKME — setup guide
===================

This is a real multi-user website starter. It needs a Firebase project to work online.
No user login or registration is used. Creators receive a private, unguessable admin link.

1) Create a Firebase project at https://console.firebase.google.com/
2) Add a Web App and copy its Firebase config.
3) Open index.html and replace the five PASTE_... values in firebaseConfig.
4) Enable Firestore Database and Storage in Firebase.
5) Install Node.js and Firebase CLI:
     npm install -g firebase-tools
     firebase login
6) In this folder run:
     firebase init
   Select Firestore, Functions and Storage. Use JavaScript for Functions.
   If prompted about an existing functions folder, keep the supplied files.
   Choose Node.js 20 or newer.
7) Deploy:
     firebase deploy --only firestore:rules,storage,functions
8) Host index.html on Firebase Hosting (or another HTTPS static host):
     firebase init hosting
     firebase deploy --only hosting

Important:
- The public link lets anyone answer. The admin link is the only way to see responses.
- Anyone who obtains the admin link can see the results. Do not post or forward it.
- Keep your Firebase project config in the page; it is not a password. Security is enforced by
  Firestore rules and Cloud Functions.
- Storage images are publicly viewable if someone has the image URL. Do not upload sensitive photos.
- Add App Check / rate limiting before sharing widely to reduce spam.
- For the WhatsApp share button, the pre-filled text is:
  "Please fill my form to see what others think of my opinions ✨" followed by the public link.

Files:
  index.html             Website
  functions/index.js     Secure backend functions
  firestore.rules        Blocks direct database access
  storage.rules          Image upload rules
  firebase.json          Firebase deployment config
  .firebaserc.example    Example project alias
