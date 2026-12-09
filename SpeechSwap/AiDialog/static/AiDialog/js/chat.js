import { UserMessage, getCookie, ChatAPI, ChatRender, ChatManager, Page} from "./modules.js";

//'csrftoken'

const checkButton = document.getElementById('check-btn');
const inputField = document.getElementById('user-answer');
const taskFromServer = document.getElementById('request-text');
const answerHint = document.getElementById('answer-hint');
const defaultAnswerHint = answerHint.textContent;

const api = new ChatAPI('/message');
const chat = new ChatRender(checkButton, inputField, taskFromServer, 0);


const chatManager = new ChatManager(api, chat);

const firstMessage = new UserMessage('Hi, I need help with my English. I want to improve my writing skills. Write me some text.');

inputField.addEventListener('keyup', (event) => {
    if (event.key === 'Enter'){
        event.preventDefault()
        if (! checkEmptyInputField()){
            sendAnswerToServer()
        }
    }
})

checkButton.addEventListener('click', () => {
    if (!checkEmptyInputField()){
        sendAnswerToServer()
    }
});

async function sendAnswerToServer(message=new UserMessage(inputField.value)){
    if (checkButton.disabled){
        return
    }

    console.log('Sending answer to server...');
    answerHint.classList.remove('is-error');
    answerHint.textContent = 'Отправляем ответ и ждём ответ от сервера...';

    try{
        const sent = await chatManager.send(message)
        if (sent){
            answerHint.textContent = defaultAnswerHint
        }
    }
    catch(error){
        console.error('Не удалось получить ответ:', error)
        answerHint.textContent = 'Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.'
        answerHint.classList.add('is-error');
    }
}

function checkEmptyInputField(){
    if (inputField.value.trim() === '') {
        inputField.classList.add('is-invalid');
        inputField.setAttribute('aria-invalid', 'true');
        inputField.focus();
        return true
    }
    inputField.classList.remove('is-invalid');
    inputField.removeAttribute('aria-invalid');
    return false
}

const nextButton = document.getElementById('next-btn')
nextButton.addEventListener('click', () => chatManager.next_page()) //?


const prevButton = document.getElementById('prev-btn')
prevButton.addEventListener('click', () => chatManager.prev_page())


sendAnswerToServer(firstMessage)