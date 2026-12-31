all: vendor yukicoder.exe node_modules/.package-lock.json
	npm run lint
	npm test
	yukicoder.exe

.PHONY: all

node_modules/.package-lock.json: package.json package-lock.json
	npm ci

vendor:
	composer install

yukicoder.exe: yukicoder.kn
	kuincl.exe -i yukicoder.kn -o yukicoder.exe
