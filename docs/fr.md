# SecurPost

Connectez votre boîte aux lettres SecurPost à Gladys

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le catalogue des intégrations externes.
2. Cherchez **SecurPost** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

> **Limite actuelle.** SecurPost ne propose pas encore de connexion pour Gladys, ni de moyen documenté d'obtenir un jeton d'API. En attendant, l'intégration ne fonctionne que pour les personnes qui ont déjà un jeton d'accès à l'API SecurPost, et ce jeton expire. Un bouton « Connecter » le remplacera dès que SecurPost le permettra.

Ouvrez l'onglet **Configuration** et renseignez :

- **Jeton d'accès** : un jeton d'accès temporaire à l'API SecurPost. Remplacez-le quand il expire.
- **Uniquement cette boîte (identifiant)** : facultatif. Laissez vide pour trouver toutes les boîtes de votre compte.
- **Adresse de l'API** : gardez la valeur par défaut sauf indication contraire.
- **Intervalle de rafraîchissement** : fréquence de lecture de la boîte (60 s minimum).

Enregistrez, puis utilisez **Tester la connexion**. L'intégration passe par le cloud SecurPost : Gladys doit avoir accès à internet.

## Utilisation

Une fois l'intégration configurée, lancez une recherche : chaque boîte de votre compte apparaît sous son nom SecurPost. Ajoutez-la à Gladys pour obtenir :

- **Mail present** (courrier présent) et **Mail waiting** (nombre de dépôts en attente) ;
- **Content** (contenu) : la dernière détection, `letter` (lettre), `parcel` (colis), `empty` (vide) ou `unknown` (inconnu) ;
- **Door open** (porte ouverte), d'après le dernier événement de la boîte ;
- **Battery** (batterie) et **Battery low** (batterie faible).

Le badge de l'appareil passe à « injoignable » quand la boîte perd sa connexion à SecurPost.

Boîte ajoutée avec la version 1.1.0 ? Lancez une recherche et mettez l'appareil à jour pour obtenir les nouvelles fonctions.

## Scènes et tableaux de bord

- **Déclencheurs** : _Courrier reçu_ (à chaque nouveau dépôt, avec un filtre lettre / colis), _Boîte vidée_, _Batterie faible_ et _Boîte déconnectée_. Variables : `battery`, `mail_count` et `content`.
- **Action** : _Relever la boîte_ lit la boîte maintenant et renvoie `mail_present`, `door_open`, `battery`, `mail_count` et `content`. Choisissez la boîte si vous en avez plusieurs. Elle n'émet jamais de déclencheur.
- **Widget** : _Boîte aux lettres_ affiche les courriers en attente, la batterie, la dernière détection et un bouton d'actualisation. Choisissez la boîte dans ses réglages.

La boîte est lue à l'intervalle de rafraîchissement : un déclencheur peut avoir ce retard, et un courrier déposé puis retiré entre deux lectures n'est pas vu.

## Dépannage

- **« SecurPost a refusé le jeton d'accès »** : le jeton est faux ou a expiré, saisissez-en un nouveau.
- **« Le cloud SecurPost est injoignable »** : vérifiez la connexion internet de Gladys. L'intégration réessaie chaque minute.
- **Aucune boîte trouvée** : vérifiez qu'elle est associée dans l'application SecurPost, et que l'identifiant de boîte est vide.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-securpost/issues).
