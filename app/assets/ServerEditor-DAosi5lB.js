import{c as H,j as e,w as S,a as m,r as o,z as f}from"./index-Q7d6X14W.js";import{R as g,E as b}from"./index-UE0pKsQp.js";import{v as C}from"./dark-BwnVjLMS.js";/* empty css              */import{P as E}from"./play-CmrJEWQd.js";const x={name:"server",size:24,node:[["rect",{width:"20",height:"8",x:"2",y:"2",rx:"2",ry:"2",key:"ngkwjq"}],["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2",ry:"2",key:"iecqi9"}],["line",{x1:"6",x2:"6.01",y1:"6",y2:"6",key:"16zg32"}],["line",{x1:"6",x2:"6.01",y1:"18",y2:"18",key:"nzw8ys"}]]};x.node;const k=H(x),P={Java:`public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}`,C:`#include <stdio.h>

int main(void) {
    puts("Hello, world!");
    return 0;
}`,"C++":`#include <iostream>

int main() {
    std::cout << "Hello, world!" << std::endl;
}`,"C#":`using System;

class Program {
    static void Main() {
        Console.WriteLine("Hello, world!");
    }
}`,TypeScript:`const message: string = "Hello, world!";
console.log(message);`,Go:`package main

import "fmt"

func main() {
    fmt.Println("Hello, world!")
}`,Rust:`fn main() {
    println!("Hello, world!");
}`,Kotlin:`fun main() {
    println("Hello, world!")
}`,Swift:'print("Hello, world!")',Ruby:'puts "Hello, world!"',PHP:`<?php
echo "Hello, world!\\n";`,Scala:`object Main extends App {
    println("Hello, world!")
}`,R:'cat("Hello, world!\\n")',Dart:`void main() {
    print("Hello, world!");
}`,Lua:'print("Hello, world!")',Perl:'print "Hello, world!\\n";',Bash:'echo "Hello, world!"',Julia:'println("Hello, world!")',Haskell:'main = putStrLn "Hello, world!"',Elixir:'IO.puts("Hello, world!")',Erlang:`-module(main).
-export([main/0]).
main() -> io:format("Hello, world!~n").`,Groovy:'println "Hello, world!"',"Objective-C":`#include <stdio.h>
int main(void) {
    puts("Hello, world!");
}`,"Visual Basic":`Module Program
    Sub Main()
        System.Console.WriteLine("Hello, world!")
    End Sub
End Module`,SQLite:"SELECT 'Hello, world!';"},R=[b.lineWrapping];function q({language:n}){return e.jsx(L,{language:n},n)}function L({language:n}){const{user:l}=S(),[i,w]=m("server:"+n,P[n]??""),[a,v]=m("server-input:"+n,""),[d,c]=o.useState(""),[t,u]=o.useState(!1),[r,p]=o.useState(),[h,j]=o.useState(!1);async function y(){u(!0),c(""),p(void 0);try{p(await f("/run","POST",{language:n,code:i,stdin:a}))}catch(s){c(s instanceof Error?s.message:"The server could not run this code.")}finally{u(!1)}}return e.jsxs("section",{className:"server-editor",children:[e.jsx("div",{className:"page-head",children:e.jsxs("h1",{children:[n," editor"]})}),e.jsxs("div",{className:"card",children:[e.jsxs("h2",{children:[e.jsx(k,{size:18})," Online runner"]}),e.jsx("p",{children:"Your draft is saved on this device. Running it requires an account and an internet connection."}),e.jsx(g,{value:i,onChange:w,theme:C,height:"300px","aria-label":n+" source",readOnly:t,extensions:R}),e.jsxs("label",{children:["Standard input",e.jsx("textarea",{disabled:t,rows:3,value:a,onChange:s=>v(s.target.value),spellCheck:!1})]}),e.jsxs("label",{className:"run-permission",children:[e.jsx("input",{type:"checkbox",checked:h,onChange:s=>j(s.target.checked)}),"I agree to send this code and input to the configured Piston service for execution."]}),!l&&e.jsx("p",{role:"status",children:"Sign in before running code on the server."}),e.jsxs("button",{className:"btn",disabled:!l||!h||!i.trim()||t,onClick:y,children:[e.jsx(E,{size:16})," ",t?"Running…":"Run on server"]}),d&&e.jsx("p",{role:"alert",children:d}),r&&e.jsxs("div",{"aria-live":"polite",children:[e.jsxs("h3",{children:["Last run · ",r.exitCode===null?"Process stopped":"Exit code "+r.exitCode]}),e.jsx("pre",{children:r.stdout||"No standard output."}),r.stderr&&e.jsxs(e.Fragment,{children:[e.jsx("h3",{children:"Standard error"}),e.jsx("pre",{children:r.stderr})]})]})]})]})}export{q as default};
