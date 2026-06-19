CONTROL DE PROVEEDORES - FIREBASE

1) Crear proyecto en Firebase con el nombre que quieras, por ejemplo: proveedores-dani.
2) Entrar a Firestore Database > Crear base de datos.
3) En app.js pegar tu firebaseConfig donde dice PEGAR_...
4) La colección que usa el sistema se llama: proveedores-dani
5) Para probar rápido, en Firestore Rules podés usar temporalmente:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}

IMPORTANTE: esas reglas son solo para probar. Si lo vas a dejar online, conviene agregar login o reglas más seguras.
