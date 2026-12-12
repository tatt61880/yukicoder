all: vendor yukicoder.exe node_modules/.package-lock.json
	npm run eslint
	npm run html-validate
	npm run stylelint
	yukicoder.exe

node_modules/.package-lock.json: package.json package-lock.json
	npm ci

vendor:
	composer install

yukicoder.exe: yukicoder.kn
	kuincl.exe -i yukicoder.kn -o yukicoder.exe
