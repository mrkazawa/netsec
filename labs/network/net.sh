#!/usr/bin/env bash
# A small shop network inside your own VM: guest, staff and server, with a router between them.
# It has no connection to the internet, to your laptop or to any other computer.
set -u
ZONES="guest staff server"
STATE=/run/shop-net
declare -A NET=([guest]=10.10.10 [staff]=10.10.20 [server]=10.10.30)
in_() { local z=$1; shift; ip netns exec "shop-$z" "$@"; }

need_root() { [ "$(id -u)" = 0 ] || { echo "Run it with sudo: sudo ./net.sh $1"; exit 1; }; }
is_up() { ip netns list | grep -q '^shop-router'; }
must_up() { is_up || { echo "The network is not running. Start it with: sudo ./net.sh up"; exit 1; }; }

down() {
  for z in $ZONES router; do
    ip netns pids "shop-$z" 2>/dev/null | xargs -r kill 2>/dev/null
    ip netns del "shop-$z" 2>/dev/null
  done
  [ -f $STATE/log ] && sysctl -qw net.netfilter.nf_log_all_netns="$(cat $STATE/log)" 2>/dev/null
  rm -rf $STATE
}

up() {
  down; mkdir -p $STATE/www-orders $STATE/www-manage $STATE/www-share
  echo "Order system" > $STATE/www-orders/index.html; echo "Management page" > $STATE/www-manage/index.html; echo "Shared folder" > $STATE/www-share/index.html
  ip netns add shop-router; in_ router ip link set lo up
  for z in $ZONES; do
    ip netns add "shop-$z"
    ip link add "to-$z" netns shop-router type veth peer name eth0 netns "shop-$z"
    in_ router ip addr add "${NET[$z]}.1/24" dev "to-$z"; in_ router ip link set "to-$z" up
    in_ "$z" ip link set lo up; in_ "$z" ip addr add "${NET[$z]}.10/24" dev eth0; in_ "$z" ip link set eth0 up
    in_ "$z" ip route add default via "${NET[$z]}.1"
  done
  in_ staff ip addr add 10.10.20.5/24 dev eth0
  in_ router sysctl -qw net.ipv4.ip_forward=1
  modprobe nf_log_syslog 2>/dev/null
  sysctl -n net.netfilter.nf_log_all_netns > $STATE/log 2>/dev/null && sysctl -qw net.netfilter.nf_log_all_netns=1 2>/dev/null
  serve server 80 orders; serve server 8080 manage; serve staff 8000 share
  sleep 1; echo "The shop network is running. Nothing is protected yet."
}

serve() { in_ "$1" setsid python3 -m http.server "$2" --directory "$STATE/www-$3" >/dev/null 2>&1 < /dev/null & }

try() { # zone, source address, target, port
  in_ "$1" curl -s -o /dev/null --noproxy '*' --interface "$2" --connect-timeout 1 "http://$3:$4/" && echo open || echo blocked
}

test_all() {
  printf '%-10s %-28s %-9s %-9s %s\n' From To Now Policy ""
  local bad=0
  while read -r who zone src dst port want what; do
    now=$(try "$zone" "$src" "$dst" "$port"); mark=""; [ "$now" = "$want" ] || { mark="<- not as agreed"; bad=$((bad + 1)); }
    printf '%-10s %-28s %-9s %-9s %s\n' "$who" "$what" "$now" "$want" "$mark"
  done <<'T'
cashier staff 10.10.20.10 10.10.30.10 80 open order system (port 80)
owner staff 10.10.20.5 10.10.30.10 80 open order system (port 80)
owner staff 10.10.20.5 10.10.30.10 8080 open management page (port 8080)
cashier staff 10.10.20.10 10.10.30.10 8080 blocked management page (port 8080)
guest guest 10.10.10.10 10.10.30.10 80 blocked order system (port 80)
guest guest 10.10.10.10 10.10.30.10 8080 blocked management page (port 8080)
guest guest 10.10.10.10 10.10.20.10 8000 blocked staff shared folder (8000)
T
  echo; [ $bad = 0 ] && echo "All 7 tests match the policy." || echo "$bad of 7 tests do not match the policy."
}

case "${1:-}" in
  up) need_root up; up ;;
  down) need_root down; down; echo "The shop network is removed." ;;
  test) need_root test; must_up; test_all ;;
  apply) need_root apply; must_up; [ -f "${2:-}" ] || { echo "Which file? For example: sudo ./net.sh apply week-13.nft"; exit 1; }
     in_ router nft -c -f "$2" && in_ router nft flush ruleset && in_ router nft -f "$2" && echo "Rules from $2 are active." || { echo "The rules were not changed. Read the message above."; exit 1; } ;;
  rules) need_root rules; must_up; in_ router nft -a list ruleset ;;
  day) need_root day; must_up   # ordinary visits, and a few that the policy does not allow
     for i in 1 2 3; do try staff 10.10.20.10 10.10.30.10 80 >/dev/null; done
     for i in $(seq 8); do try guest 10.10.10.10 10.10.30.10 8080 >/dev/null; done
     try staff 10.10.20.10 10.10.30.10 8080 >/dev/null
     echo "A short working day has passed. What does the log say?" ;;
  log) need_root log
     { journalctl -k --no-pager -o short-iso --since "1 hour ago" 2>/dev/null | grep SHOP-BLOCK; } || dmesg | grep SHOP-BLOCK || echo "The log has no SHOP-BLOCK lines." ;;
  *) echo "Use: sudo ./net.sh up | test | apply FILE | rules | day | log | down" ;;
esac
