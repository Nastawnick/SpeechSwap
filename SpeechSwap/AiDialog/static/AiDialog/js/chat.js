import { UserMessage, ChatAPI, ChatRender, ChatManager} from "./modules.js";

//'csrftoken'

const checkButton = document.getElementById('check-btn');
const inputField = document.getElementById('user-answer');
const taskFromServer = document.getElementById('request-text');
const answerHint = document.getElementById('answer-hint');
const defaultAnswerHint = answerHint.textContent;

const api = new ChatAPI('/message/');
const chat = new ChatRender(checkButton, inputField, taskFromServer, 0);
chat.onPageRender = () => showPageHint()


const chatManager = new ChatManager(api, chat);

const firstMessage = new UserMessage('Hi, I need help with my English. I want to improve my writing skills. Write me some text.');

inputField.addEventListener('keydown', (event) => {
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
        const pageIndex = chat.position
        const page = chat.pageSet[pageIndex]
        page.user_text = message.text
        const response = await chatManager.checkAnswer(message.text, page.server_text_id, pageIndex)
        if (response && chat.position === pageIndex){
            page.annotation = response.feedback
            page.status = response.is_correct ? 'success' : 'fail'
            showPageHint()
        }
    }
    catch(error){
        console.error('Не удалось получить ответ:', error)
        chat.pageSet[chat.position].annotation = 'Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.'
        chat.pageSet[chat.position].status = 'fail'
        showPageHint()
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
nextButton.addEventListener('click', () => {
    chat.pageSet[chat.position].user_text = inputField.value
    chatManager.next_page()
    showPageHint()
})


const prevButton = document.getElementById('prev-btn')
prevButton.addEventListener('click', () => {
    chat.pageSet[chat.position].user_text = inputField.value
    chatManager.prev_page()
    showPageHint()
})


function showPageHint(){
    const page = chat.pageSet[chat.position]
    answerHint.textContent = page.annotation || defaultAnswerHint
    answerHint.classList.toggle('is-error', page.status === 'fail')
}

chatManager.loadTaskSet(firstMessage.text).catch(error => {
    console.error('Не удалось загрузить задания:', error)
    answerHint.textContent = 'Не удалось загрузить задания. Проверьте соединение и обновите страницу.'
    answerHint.classList.add('is-error')
});
