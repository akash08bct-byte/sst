import tailwind from 'tailwindcss'
export default {server:{proxy:{'/api':'http://127.0.0.1:3000'}},css:{postcss:{plugins:[tailwind({content:['./frontend/src/**/*.tsx']})]}}}
