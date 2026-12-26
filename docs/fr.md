# SecurPost

Connectez votre boîte aux lettres SecurPost à Gladys

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le catalogue des intégrations externes.
2. Cherchez **SecurPost** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Jeton d'API** : le jeton personnel de votre compte SecurPost.
- **Identifiant de la boîte** : l'identifiant de votre boîte dans SecurPost. Le modifier crée un nouvel appareil.
- **Adresse de l'API** : gardez la valeur par défaut sauf indication contraire.
- **Intervalle de rafraîchissement** : fréquence de lecture de la boîte (60 s minimum).

Enregistrez, puis utilisez **Tester la connexion**. L'intégration passe par le cloud SecurPost : la boîte doit avoir accès à internet.

## Utilisation

Une fois configurée, lancez une recherche : l'appareil **SecurPost mailbox** apparaît avec trois fonctions : courrier présent, porte ouverte et batterie. Ajoutez-le à vos tableaux de bord.

## Scènes et tableaux de bord

- **Déclencheurs** : _Courrier reçu_, _Boîte vidée_, _Batterie faible_ et _Boîte déconnectée_, émis quand la boîte change d'état (variable : `battery`).
- **Action** : _Relever la boîte_ lit la boîte maintenant et renvoie `mail_present`, `door_open` et `battery`. Elle n'émet jamais de déclencheur.
- **Widget** : _Boîte aux lettres_ affiche la présence de courrier et la batterie, avec un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-securpost/issues).
