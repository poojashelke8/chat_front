import React,{useState,useEffect} from 'react'
import axios from "axios"

const Chat_People = ({onUserSelect}) => {
  
    const [users,setUsers] = useState([])
    const [receiverId,setReceiverId] = useState();

    const handleUserClick = (user) => {
        setReceiverId(user)
        onUserSelect(user)  // ← call it here, remove localStorage
        console.log(user.id, "receiver_id")
    }


    useEffect(()=>{
        console.log("heyy")
        const getMembers = async ()=>{
            try{

                const response = await axios.get(  "http://127.0.0.1:8002/users/all_users")
                setUsers(response.data)
                console.log(response,"members")
            }catch(err){
                console.log(err,"error")
            }

        }
        getMembers()
    },[])
  return (
<div className='d-flex flex-wrap w-100'>
        <div className='p-1 d-flex flex-wrap align-items-center gap-4'>
            <div className="dropdown">
                <button
                    className="btn"
                    type="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                >
                    <i className="bi bi-list fs-3"></i>
                    {/* menu */}
                </button>

                <ul className="dropdown-menu">
                <li>
                    <button
                    className="dropdown-item"
                    onClick={() => console.log("Room Chat")}
                    >
                    Room Chat
                    </button>
                </li>

                <li>
                    <button
                    className="dropdown-item"
                    onClick={() => console.log("Add Member")}
                    >
                    Add Member
                    </button>
                </li>
                </ul>
            </div>
            <h5 className="mb-0">Chats</h5>
        </div>
    

        <div className='p-2 d-flex flex-column justify-content-start align-items-start gap-1 w-100'>
    {users.map((user) => (
        <div key={user.id} 
        onClick={()=>handleUserClick(user)}
            className='d-flex align-items-center gap-2 p-3  w-100'
            style={{
                border: "1px solid #e0e0e0",
                borderRadius: "12px",
                cursor: "pointer",
                backgroundColor: "#fff",
                boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
                transition: "background 0.2s",

            }}
            
            
            >
                 <div className='d-flex align-items-center justify-content-center rounded-circle'
                style={{
                    width: "45px",
                    height: "45px",
                    backgroundColor: "#6c63ff",
                    color: "#fff",
                    fontWeight: "bold",
                    fontSize: "18px",
                    flexShrink: 0
                }}>
                {user.username.charAt(0).toUpperCase()}
            </div>
                <div className='d-flex flex-column'>
                <span style={{ fontWeight: "600", fontSize: "15px" }}>{user.username}</span>
                <span style={{ fontSize: "12px", color: "#888" }}>Online</span>
            </div>
                </div>
            ))}
            <hr/>
        </div>
        
        
    </div>
  )
}

export default Chat_People