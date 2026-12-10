# 023. nginx du VPS partagé à la place de Caddy

Date : 2026-12-09

## Contexte

Le VPS retenu héberge déjà six autres sites. Son nginx occupe les ports 80 et 443 et certbot y gère les certificats. Le conteneur Caddy prévu par la décision 017 ne peut pas prendre ces ports.

## Options envisagées

Caddy derrière nginx (deux proxys en chaîne) ; un second serveur ; le nginx du VPS seul.

## Choix

Le nginx du VPS relaie `okayturtle.com` vers l'application, publiée sur `127.0.0.1:3009` seulement. Caddy et son `Caddyfile` sont retirés. Le vhost est dans `deploy/nginx-okayturtle.conf` ; `scripts/install.sh` et `scripts/update.sh` installent et mettent à jour.

## Raison

Même montage que les autres sites du serveur, un seul proxy à maintenir. Le vhost reprend ce que faisait Caddy : `/api/cron/` refusé depuis l'extérieur, requêtes limitées à 1 Mo, `X-Forwarded-For` écrasé par l'adresse réelle du client. Il ajoute un journal d'accès sans la chaîne de requête, pour ne pas y garder les jetons des liens magiques.
