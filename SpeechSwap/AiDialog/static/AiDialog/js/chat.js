function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// const csrfToken = getCookie('csrftoken');
// console.log('CSRF Token:', csrfToken);

class Message{
    constructor(){
        this.chat = document.getElementById('chat')
        this.container = document.createElement('div')
        this.msg_block = document.createElement('div')
        this.msg_block.className = `msg-block`
        this.text = document.createElement('span')
    }

    setClass(sender){
        this.container.className = `message ${sender}`;
        return this
    }

    setText(msg_text){
        this.text.className = `text`
        this.text.innerHTML = msg_text
        this.msg_block.prepend(this.text)
        return this
    }

    createDetailsBlock(header, content){
        const summary = document.createElement('summary')
        const summary_text = document.createElement('p')
        summary_text.textContent = content
        summary.textContent = header
        const details = document.createElement('details')
        details.appendChild(summary)
        details.appendChild(summary_text)
        this.msg_block.appendChild(details)
        return this
    }

    setServerMessage(msg_text, response){
        this.msg_block.replaceChildren()
        this.setText(msg_text)
        this.serverResponse(response)
        return this
    }

    //Этот метод изменить - дублирует setServerMessage
    setServerError(msg_error){
        this.msg_block.replaceChildren()
        this.setText(msg_error)
    }

    setUserMessage(response){
    //Добавить асинхронное ожидание ответа от сервера, после чего добавлять к вводу пользователя
        this.serverResponseForUser(response)
        return this
    }

    serverResponse(response){
        const headers = {
        'question_on_russian':'Перевод на русский',
        'answer_on_russian':'Вариант ответа',
        'answer_on_english':'Вариант ответа (на английском)',
        }
        for (let key in response){
            if (headers.hasOwnProperty(key)){
                this.createDetailsBlock(headers[key], response[key])
            }
        }
        console.log('response')
        console.log(response)
        this.isCorrect(response)
        return this
    }

    serverResponseForUser(response){
        const headers = {
        'explanation':'Пояснение',
        }
        for (let key in response){
            if (headers.hasOwnProperty(key)){
                this.createDetailsBlock(headers[key], response[key])
            }
        }
        console.log('response')
        console.log(response)
        this.isCorrect(response)
        return this
    }

    feedback(response){
        this.createDetailsBlock('Обратная связь', `${response['feedback']}\n${response['explanation']}`)
    }

    isCorrect(response){
        console.log('response start')
        const user_msg_blocks = document.querySelectorAll('.bot-2');
        const user_msg_block = user_msg_blocks[user_msg_blocks.length - 1];
        console.log('user_msg_block', user_msg_block);
        const user_msg = user_msg_block.querySelector('.msg-block');
        console.log('user_msg', user_msg);


        if (user_msg_blocks.length != 1){
        console.log('user_msg_blocks.length: ',user_msg_blocks.length)
            if (response.is_correct === true){
            console.log('TRUE')
            // user_msg.style.backgroundColor = '#14730d'
            user_msg.classList.add('success')
        }
            else{
                console.log('FALSE')
                // user_msg.style.backgroundColor = '#c72d1b'
                user_msg.classList.add('error')
            }
        }
    }

    renderWaiting(){
        const dots = document.createElement('div')
        dots.className = 'dots'

        for (let i = 0; i < 3; i++){
            const dot = document.createElement('span')
            dot.className = 'dot'
            dots.appendChild(dot)
        }
        this.msg_block.replaceChildren(dots)
        return this
    }

    replaceWaiting(){
        this.msg_block.replaceChildren(dots)
        return this
    }

    render(){
        this.container.appendChild(this.msg_block)
        this.chat.appendChild(this.container)
    }
}

inputField = document.getElementById('chat-input');

//function renderWaiting(container){
//    const dots = document.createElement('div')
//    dots.className = 'dots'
//
//    for (let i = 0; i < 3; i++){
//        const dot = document.createElement('span')
//        dot.className = 'dot'
//        dots.appendChild(dot)
//    }
//    container.appendChild(dots)
//}

function handleInput(){
    const csrfToken = getCookie('csrftoken');
    console.log('CSRF Token:', csrfToken);

    inputField = document.getElementById('chat-input');
    const text = inputField.value;
    // const history = storage.
    console.log('text:', text)
    if (inputField.value.trim()!==''){
        const message = new Message()
        message.setClass('bot-2').setText(text).render()
        inputField.value = '';

        const server_message = new Message()

        server_message.setClass('bot-1').renderWaiting().render()
        fetch('/dialog/message',{
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            credentials: 'include',
            body: JSON.stringify(
                {message: text}
            )
        })
        .then(response => {
            const data = response.json()
            return data;
        })
        .then(data => {
            console.log('JSON RESPONSE DATA:', data)

            const response = data['response']

            if (typeof response === "object" && response !== null){
                console.log('THIS IS {}')
            }
            else{
                server_message.setServerError('Произошла ошибка:(<br>Обновите страницу и напишите ответ снова...')
                server_message.msg_block.style.backgroundColor = '#c72d1b'
                server_message.msg_block.classList.add('error')
                console.log('THIS IS NOT {}:', typeof(response))
            }

            const text = response['question_on_english']
//            server_message.setText(text).serverResponse(data['response']).render()
            console.log('feedback: ', response)
            message.serverResponseForUser(response)
            console.log('feedback is done')
            server_message.setServerMessage(text,response).render()

        })
        .then( () =>{
            const chat_value = document.getElementById('chat').innerHTML;
            storage.save(chat_value)

            console.log('STORAGE:', storage.history)
            console.log('LOCAL STORAGE:', JSON.parse(localStorage.getItem('searchHistory')))
        })
        inputField.focus()

    }
    else{
        console.log('Пустой ввод')
    }
}

button = document.getElementById('enter-btn');

button.addEventListener('click', function(event){
    handleInput()
})

inputField.addEventListener('keydown', function(event){
    if (event.key=='Enter'){
        event.preventDefault();
        handleInput()
    }
})

function autoResize(){
    const input = document.getElementById('chat-input')
    const input_wrapper = document.querySelector('.input')
    input.style.height = 'auto';
    const maxHeight = parseInt(getComputedStyle(input_wrapper).maxHeight)
    const paddings = 2*parseInt(getComputedStyle(input).padding)
    console.log(paddings)
    const newHeight = Math.min(input.scrollHeight-paddings, maxHeight-paddings);
    
    input.style.height = newHeight + 'px';

    input_wrapper.style.minHeight = Math.min(newHeight + 16, maxHeight) + 'px';
}

const input = document.getElementById('chat-input')
input.addEventListener('input',autoResize)

close_left_bar = document.getElementById('close-btn')

close_left_bar.addEventListener('click',closeLeftBar)

function closeLeftBar(){
    left_bar = document.getElementById('left-side')
    left_bar.classList.toggle('open')
}

class LocalStorage{
    constructor(){
        this.history = null
    }

    load(){
        const storage = JSON.parse(localStorage.getItem('searchHistory'))
        // console.log('load successfull', storage)
        this.history = storage

        return storage
    }

    save(data){
        localStorage.setItem('searchHistory', JSON.stringify(data));
        // console.log('save successfull', data)
        this.load()
    }
}

const storage = new LocalStorage();
storage.load()
// console.log('STORAGE AFTER RELOAD:', storage)
const chat = document.getElementById('chat');
chat.innerHTML = storage.history