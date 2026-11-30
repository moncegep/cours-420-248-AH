// Le secret qui signe les jetons vient de l'environnement, jamais du code.
// En développement, il est lu dans le fichier .env (voir .env.exemple).

export const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET est absent ou trop court : copier .env.exemple en .env et y mettre un secret.');
}
