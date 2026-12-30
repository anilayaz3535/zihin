cd /tmp/claude-0/s/078024904778/scratchpad/kas; n=$1; export OPENBLAS_NUM_THREADS=1; rm -f log/w$n.txt
[ $n = 20 ] && export RENK=20 LEKE=1 TM=.85; [ $n = 18 ] && export RENK=18 LEKE=1 TM=.95; [ $n = 21 ] && export RENK=21 KOYU=1; [ $n = 9 ] && export RENK=9
python3 uret.py ek4 n2 $n > log/m$n.txt 2>&1 && python3 sik.py n2/fighter$n.glb s/fighter$n.glb > log/w$n.txt && python3 gizli.py s s2 $n >> log/w$n.txt 2>&1 && ln -sfn $PWD/s2/fighter$n.glb ../srvV1/fighter$n.glb && echo TAMAM >> log/w$n.txt || echo HATA >> log/w$n.txt
