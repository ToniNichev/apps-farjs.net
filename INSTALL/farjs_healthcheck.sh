#!/bin/bash
# A simple script to check if a process is running and if not will
# restart the process and send a mail.
################################################
# The name of the program we want to check
PROGRAM="node server_node.js"
 
# The user we would like notified of the restart
MAILUSER="toni.nichev@gmail.com"
################################################
echo "checking farjs ..."
 

PROCESSPID=$(pidof $PROGRAM)

if [ -z "$PROCESSPID" ];
then
	# service $PROGRAM restart
	# echo mail -s "Service $PROGRAM was found to be stopped on $HOSTNAME at $(date) and has been restarted" $MAILUSER << /dev/null
	echo "$PROGRAM had FAILED, Restarting ..."
	nohup node /Users/toninichev/MyCloud/WORKSPACE/www/html/projects/DEV/sandbox/Projects/FarJS/src/production/server_node.js &
fi


